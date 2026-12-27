export const environment = {
  production: true,
  // Same-origin path: nginx (prod) or proxy.conf.json (ng serve) forwards it to the backend
  API_URL: '/backend-api',
  // Hosted video API (platform-training-server) and the custom player web component (platform-training-react)
  MEDIA_API_URL: '/media-api',
  PLAYER_URL: '/player/platform-player.js',
};
