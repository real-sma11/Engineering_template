import {test} from 'node:test';
import {build,compare} from './goldens/create-goldens.mjs';

test('default behaviour equals the goldens',t=>compare(build(t)));
