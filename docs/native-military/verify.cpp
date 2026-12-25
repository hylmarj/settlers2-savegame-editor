// Build inside the RttR source tree as described in README.md.
// This probe uses only the engine to read and write snapshots.

#include "Cheats.h"
#include "EventManager.h"
#include "Game.h"
#include "GameEvent.h"
#include "GamePlayer.h"
#include "ILocalGameState.h"
#include "RttrConfig.h"
#include "RttrForeachPt.h"
#include "Savegame.h"
#include "SerializedGameData.h"
#include "addons/const_addons.h"
#include "buildings/nobBaseWarehouse.h"
#include "buildings/nobMilitary.h"
#include "factories/GameCommandFactory.h"
#include "figures/nofPassiveSoldier.h"
#include "gameData/MilitaryConsts.h"
#include <algorithm>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <memory>
#include <set>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

namespace
{
namespace fs = std::filesystem;

/** Keep probe checks active when the engine is built in release mode. */
void require(bool condition, const std::string &message)
{
    if (!condition)
        throw std::runtime_error(message);
}

/** Placement is local to the world. Reject any attempt to enqueue a client command. */
class NoClientCommands final : public GameCommandFactory
{
    /** @param command Unused. No network client is attached to this probe.
     *  @returns Never returns. The test stops on an unexpected game command.
     */
    bool addGC(gc::GameCommandPtr /* command */) override
    {
        throw std::runtime_error("Unexpected client command");
    }
};

/**
 * Exercise the real cheat on the first two eligible tiles. The world must have
 * building quality information before the engine can decide where to place an HQ.
 * @param game Loaded single-player game with a human in the first player slot.
 * @returns Nothing. A failure prevents writing an incomplete test fixture.
 */
void addHeadquarters(Game &game)
{
    game.start(true);
    auto &world = game.world_;
    NoClientCommands commands;
    Cheats cheats(world, commands);
    require(cheats.areCheatsAllowed(), "The game does not allow cheats here");
    const auto &player = world.getPlayer(0);
    require(player.ps == PlayerState::Occupied, "Use a human in the first slot");
    const auto &stores = player.getBuildingRegister().getStorehouses();
    const auto target = stores.size() + 2;
    cheats.toggleCheatMode();
    RTTR_FOREACH_PT(MapPoint, world.getSize())
    {
        world.recalcBQ(pt);
        if (!cheats.canPlaceCheatBuilding(pt))
            continue;
        cheats.placeCheatBuilding(pt, player);
        std::cout << "Headquarters placed at (" << pt.x << ", " << pt.y << ")\n";
        if (stores.size() == target)
        {
            cheats.toggleCheatMode();
            return;
        }
    }
    throw std::runtime_error("Two eligible headquarters sites required");
}

/** RttR has process-wide object counters. Destroy the current game before loading its replacement. */
class RoundTrip
{
    NullLocalGameState local;
    std::string mapName;

public:
    /** Read the full game using its own engine. For an optional test fixture,
     * enable the add-on in the local settings before constructing the world.
     * @param path Trusted local input. The probe never overwrites it.
     * @param leather Prepare a Leather Economy test game on the first load only.
     * @returns A new game with the loaded world, players, inventory and scheduler.
     */
    std::unique_ptr<Game> load(const fs::path &path, bool leather = false)
    {
        Savegame file;
        if (!file.load(path.string(), SaveGameDataToLoad::All))
            throw std::runtime_error(file.getLastErrorMsg());
        if (leather)
            file.ggs.setSelection(AddonId::LEATHER, 1);
        mapName = file.getMapName();
        std::vector<PlayerInfo> players;
        for (unsigned i = 0; i < file.getNumPlayers(); ++i)
            players.emplace_back(file.getPlayer(i));
        auto game = std::make_unique<Game>(file.ggs, file.start_gf, players);
        file.sgd.readSnapshot(*game, local);
        return game;
    }

    /** Serialize the current game with its own players, options and frame counter. */
    void save(const Game &game, const fs::path &path) const
    {
        Savegame file;
        for (const auto &player : game.world_.getPlayers())
            file.addPlayer(player);
        file.ggs = game.ggs_;
        file.start_gf = game.em_->getCurrentGF();
        file.sgd.makeSnapshot(game);
        require(file.save(path.string(), mapName), "Engine save failed");
    }
};

/** Preserve the engine's index order for checking changes to owner and warehouse totals. */
void writeCounts(std::ostream &out, const Inventory &inventory)
{
    for (auto count : inventory.goods)
        out << ' ' << count;
    for (auto count : inventory.people)
        out << ' ' << count;
    for (auto count : inventory.armoredSoldiers)
        out << ' ' << count;
}

/** Check the scheduler independently of the pointers read from the military building. */
std::set<const GameEvent *> scheduledEvents(const EventManager &manager)
{
    std::set<const GameEvent *> events;
    std::set<unsigned> ids;
    for (const auto *event : manager.getEvents())
    {
        require(event && events.insert(event).second, "Null or duplicate event");
        const auto id = event->getInstanceId();
        require(id > 0 && id < manager.getEventInstanceCtr() && ids.insert(id).second, "Invalid event ID");
        require(event->getTargetGF() > manager.getCurrentGF(), "Overdue event");
    }
    require(events.size() == manager.getNumActiveEvents(), "Active event count mismatch");
    return events;
}

/** Collect one frame. IDs identify residents across posts, even when two soldiers share a rank. */
class Frame
{
    std::ostringstream out;
    const unsigned frame;
    const std::set<const GameEvent *> events;
    std::set<unsigned> residents;
    const bool running;

    /** Only report a timer after checking both ends of the building-to-scheduler link. */
    unsigned delay(const nobMilitary &building, const GameEvent *event, unsigned kind) const
    {
        if (!event)
            return 0;
        require(events.count(event) && event->obj == &building && event->id == kind,
                "Invalid event on military building " + std::to_string(building.getObjId()));
        return event->getTargetGF() - frame;
    }

    /** Verify the exact engine order on load. During simulation, event 4
     * sets armor in place. A fresh suit can temporarily put two equipped
     * residents of equal rank in reverse ID order. Reloading sorts those IDs.
     * @param building Post observed without changing the engine container.
     * @param owner Registered player slot.
     * @returns Nothing. Rows retain every soldier field in engine reload order.
     */
    void writeResidents(const nobMilitary &building, unsigned owner)
    {
        const auto id = building.getObjId();
        const auto context = " at building " + std::to_string(id);
        std::vector<const nofPassiveSoldier *> observed;
        const nofPassiveSoldier *previous = nullptr;
        for (const auto &soldier : building.getTroops())
        {
            const auto sid = soldier.getObjId();
            const auto rank = soldier.getRank();
            const auto hp = soldier.getHitpoints();
            require(sid && sid <= GameObject::getObjIDCounter() && residents.insert(sid).second,
                    "Invalid resident ID" + context);
            require(soldier.getPlayer() == owner && soldier.getHome() == &building, "Wrong home" + context);
            require(rank < HITPOINTS.size() && hp > 0 && hp <= HITPOINTS[rank],
                    "Bad rank or health" + context);
            if (previous && !ComparatorSoldiersByRank{}(previous, &soldier))
            {
                require(running && previous->getRank() == rank && previous->hasArmor() && soldier.hasArmor(),
                        "Unsorted roster" + context);
            }
            observed.push_back(&soldier);
            previous = &soldier;
        }
        if (running)
            std::sort(observed.begin(), observed.end(), ComparatorSoldiersByRank{});
        for (const auto *soldier : observed)
        {
            out << "S " << id << ' ' << soldier->getObjId() << ' ' << +soldier->getRank() << ' '
                << +soldier->getHitpoints() << ' ' << soldier->hasArmor() << ' ' << bool(soldier->healing_event)
                << '\n';
        }
    }

    /** Separate residents and stored supplies from all three kinds of incoming orders. */
    void writePost(const nobMilitary &b, unsigned owner)
    {
        const auto context = " at building " + std::to_string(b.getObjId());
        require(b.getPlayer() == owner, "Wrong owner" + context);
        require(b.getNumTroops() <= b.getMaxTroopsCt(), "Too many residents" + context);
        require(b.getNumCoins() + b.ordered_coins.size() <= b.getMaxCoinCt(), "Too many coins" + context);
        require(b.isGoldDisabled() == b.isGoldDisabledVirtual(), "Coin delivery toggle mismatch" + context);
        require(b.getNumArmor() + b.ordered_armor.size() <= b.getMaxArmorCt(), "Too much armor" + context);
        require(b.isArmorAllowed() == b.isArmorAllowedVirtual(), "Armor delivery toggle mismatch" + context);
        out << "M " << owner << ' ' << b.getObjId() << ' ' << +b.getPos().x << ' ' << +b.getPos().y << ' '
            << int(b.getBuildingType()) << ' ' << b.getMaxTroopsCt() << ' ' << b.getNumTroops() << ' '
            << b.getTotalSoldiers() << ' ' << b.ordered_troops.size() << ' ' << b.troops_on_mission.size()
            << ' ' << bool(b.defender_) << ' ' << b.far_away_capturers.size() << ' ' << b.getMaxCoinCt()
            << ' ' << +b.getNumCoins() << ' ' << b.ordered_coins.size() << ' ' << !b.isGoldDisabled() << ' '
            << +b.getNumArmor() << ' ' << b.capturing << ' ' << b.new_built << ' '
            << delay(b, b.gold_order_event, 1) << ' ' << delay(b, b.upgrade_event, 2) << ' '
            << delay(b, b.armor_order_event, 3) << ' ' << delay(b, b.armor_upgrade_event, 4);
        for (const auto limit : b.troop_limits)
            out << ' ' << +limit;
        out << ' ' << b.getMaxArmorCt() << ' ' << b.ordered_armor.size() << ' ' << b.isArmorAllowed() << '\n';
        writeResidents(b, owner);
    }

public:
    /** Record all active owners, including AI slots, in the engine's registration order. */
    explicit Frame(const Game &game, bool simulating = false)
        : frame(game.em_->getCurrentGF()), events(scheduledEvents(*game.em_)), running(simulating)
    {
        out << "G " << frame << ' ' << GameObject::getNumObjs() << ' ' << GameObject::getObjIDCounter() << ' '
            << events.size() << ' ' << game.em_->getEventInstanceCtr() << ' '
            << game.ggs_.getMaxMilitaryRank() << ' ' << game.ggs_.isEnabled(AddonId::LEATHER) << '\n';
        for (unsigned owner = 0; owner < game.world_.getNumPlayers(); ++owner)
        {
            const auto &player = game.world_.getPlayer(owner);
            if (!player.isUsed())
                continue;
            out << "P " << owner;
            writeCounts(out, player.getInventory());
            out << '\n';
            const auto &buildings = player.getBuildingRegister();
            for (const auto *store : buildings.getStorehouses())
            {
                out << "W " << owner << ' ' << store->getObjId();
                writeCounts(out, store->getInventory());
                writeCounts(out, store->inventory.real);
                out << '\n';
            }
            for (const auto *post : buildings.getMilitaryBuildings())
                writePost(*post, owner);
        }
    }

    /** Save the observation for manual review and return the same text for exact comparison. */
    std::string write(const fs::path &path) const
    {
        std::ofstream file;
        file.exceptions(std::ios::badbit | std::ios::failbit);
        file.open(path);
        file << out.str();
        file.close();
        return out.str();
    }
};

/** Compare semantic observations. A newer engine may upgrade the save format on disk. */
void checkReload(RoundTrip &engine, std::unique_ptr<Game> &game, const fs::path &directory,
                 const std::string &name, bool simulating)
{
    const auto before = Frame(*game, simulating).write(directory / (name + ".txt"));
    const auto path = directory / (name + ".sav");
    engine.save(*game, path);
    game.reset();
    game = engine.load(path);
    const auto after = Frame(*game).write(directory / (name + "-reloaded.txt"));
    require(before == after, "State changed after " + name + " reload");
}
} // namespace

/** Run 1,000 game frames without UI or new player commands. Refuse existing output paths. */
int main(int argc, char **argv)
{
    try
    {
        const bool extra = argc == 4 && std::string(argv[3]) == "--add-headquarters";
        const bool leather = argc == 4 && std::string(argv[3]) == "--enable-leather";
        require(argc == 3 || extra || leather,
                "Usage: verify-military input.sav NEW_DIRECTORY [--add-headquarters|--enable-leather]");
        const fs::path source = fs::absolute(argv[1]);
        const fs::path directory = fs::absolute(argv[2]);
        require(fs::is_regular_file(source), "Missing input file");
        require(fs::create_directory(directory), "Use a fresh output directory");
        require(RTTRCONFIG.init(), "RttR configuration failed");
        RoundTrip engine;
        auto game = engine.load(source, leather);
        if (extra)
            addHeadquarters(*game);
        checkReload(engine, game, directory, "initial", false);
        game->start(true);
        for (unsigned step = 1; step <= 1000; ++step)
        {
            game->runGF();
            if (step == 1 || step == 50 || step == 100 || step == 200 || step == 400 || step == 600)
                Frame(*game, true).write(directory / ("step-" + std::to_string(step) + ".txt"));
        }
        checkReload(engine, game, directory, "advanced", true);
        std::cout << "Both reloads matched. Simulated 1000 game frames.\n";
        return 0;
    }
    catch (const std::exception &error)
    {
        std::cerr << error.what() << '\n';
        return 1;
    }
}
