declare module 'mp4box' {
  interface Track {
    id: number;
    codec: string;
    video?: { width: number; height: number };
  }
  interface Info {
    videoTracks: Track[];
    audioTracks: Track[];
    duration: number;
    timescale: number;
  }
  interface File {
    onReady: (info: Info) => void;
    onError: (message: string) => void;
    onSegment: (id: number, track: unknown, data: ArrayBuffer, sample: number) => void;
    setSegmentOptions(
      id: number,
      track: unknown,
      options: { nbSamples: number; rapAlignement: boolean },
    ): void;
    unsetSegmentOptions(id: number): void;
    initializeSegmentation(): { id: number; buffer: ArrayBuffer }[];
    appendBuffer(buffer: ArrayBuffer & { fileStart: number }): number;
    seek(time: number, rap: boolean): { offset: number; time: number };
    releaseUsedSamples(id: number, sample: number): void;
    start(): void;
    stop(): void;
    flush(): void;
  }
  export function createFile(keepMdatData?: boolean): File;
}
declare module '*Polyfill' {
  const polyfill: { install(): void };
  export default polyfill;
}
