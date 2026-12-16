import {suite} from './run.mjs';
await suite(process.argv[2],'sample.mjs',JSON.parse(process.argv[3]));
