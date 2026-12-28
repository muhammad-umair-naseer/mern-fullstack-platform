import './cx-session.js';

window.cxConnect.finish((token) => window.cxSession.exchange(token).then(Boolean));
