import { exchangeToken } from './cx-session.js';

window.cxConnect.finish((token) => exchangeToken(token).then(Boolean));
