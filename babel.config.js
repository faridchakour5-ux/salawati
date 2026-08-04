module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'react' }]],
    plugins: [
      // react-native-worklets/plugin powers Reanimated 4 worklets.
      // It must stay last in the plugin list.
      'react-native-worklets/plugin',
    ],
  };
};
