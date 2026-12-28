import { createClient } from '@gdc/shared';

export const api = createClient({ baseUrl: '/api', client: 'web' });
