import { render } from 'preact';
import { App } from './ui/App';
import './styles/base.css';
import './styles/landing.css';
import './map/map.css';
import './styles/editor.css';
import './styles/army.css';
import './styles/posts.css';
import './styles/roster.css';
import './styles/batch.css';
import './styles/finder.css';

// The entry script is deferred until the static shell has been parsed.
const root = document.getElementById('app')!;
// Static hosts also serve a readable first page to visitors without JavaScript.
root.replaceChildren();
render(<App />, root);
