/**
 * Metro Bundler Yapılandırması (metro.config.js)
 * expo-sqlite'ın Chrome/Web üzerinde (wa-sqlite.wasm + Web Worker) sorunsuz
 * çalışması için .wasm uzantı desteği ve COOP/COEP başlıklarını ekler.
 */

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// wa-sqlite.wasm dosyasını statik asset olarak sun
config.resolver.assetExts.push('wasm');

// Chrome üzerinde expo-sqlite Web Worker (SharedArrayBuffer / OPFS) için gerekli güvenlik başlıkları
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    middleware(req, res, next);
  };
};

module.exports = config;
