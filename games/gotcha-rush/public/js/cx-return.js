import { cxAuth } from './cx-auth.js';

window.cxConnect.finish((token, { country }) => cxAuth.acceptToken(token, { country }).then((r) => r.ok));
