import {Config} from '@remotion/cli/config';

Config.setEntryPoint('./Engine/Renderer/index.tsx');
Config.setCodec('h264');
Config.setAudioCodec('aac');
Config.setSampleRate(48000);
Config.setHardwareAcceleration('disable');
