// Run once: node scripts/vapid.js   Prints the key pair that lets Bard's server send notifications.
// Put both in the Vercel project's environment variables. The private key must never be committed.
const ecdh = require('crypto').createECDH('prime256v1');
ecdh.generateKeys();
console.log(`VAPID_PUBLIC_KEY=${ecdh.getPublicKey('base64url')}\nVAPID_PRIVATE_KEY=${ecdh.getPrivateKey('base64url')}`);
