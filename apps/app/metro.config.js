// Expo's Metro config. The website's build (scripts/web-build.ts) sets ISLAM200QA_WEB_EXPORT,
// which gives the export's assets plain addresses (plugins/plain-asset-paths.js). The apps' native
// builds and the dev server keep Expo's asset paths.
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
if (process.env.ISLAM200QA_WEB_EXPORT === "1") {
  config.transformer.assetPlugins = [...(config.transformer.assetPlugins ?? []), require.resolve("./plugins/plain-asset-paths.js")];
}

module.exports = config;
