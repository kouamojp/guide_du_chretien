import { createClient } from '@gdc/shared';
import { readPath } from './paths';

export const api = createClient({ baseUrl: '/api', client: 'web', getLang: () => readPath(window.location.pathname).lang });
