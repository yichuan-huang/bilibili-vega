const viewer = process.env.VEGA_PROFILE === 'viewer';
module.exports = {
  project: { kepler: { sourceDir: '.' } },
  dependency: {
    platforms: {
      kepler: {
        autolink: {
          [viewer ? 'BiliMemory' : 'BiliCast']: {
            libraryName: viewer ? 'libbilimemory.so' : 'libbilicast.so',
            provider: 'application',
            linkDynamic: true,
            components: [],
            turbomodules: viewer ? ['BiliMemory'] : ['Cast', 'BiliMemory'],
          },
        },
      },
    },
  },
};
