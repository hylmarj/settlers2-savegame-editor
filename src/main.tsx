import { render } from 'preact';
import { App } from './ui/App';
import './styles/base.css';
import './styles/landing.css';
import './map/map.css';
import './styles/editor.css';
import './styles/army.css';

// The entry script is deferred until the static shell has been parsed.
render(<App />, document.getElementById('app')!);
