import { Config } from '@remotion/cli/config';
// Chromium do ambiente (sem download) e WebGL por software, necessário para o three.js em modo headless
Config.setBrowserExecutable('/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell');
Config.setChromiumOpenGlRenderer('swangle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setConcurrency(3);
Config.setCodec('h264');
Config.setCrf(16);
