import 'server-only';

import { auth } from '@/auth';
import { headers } from 'next/headers';
import { cache } from 'react';
import { findUserById } from './repository';

export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const userId = session?.user?.id;
  if (!userId) {
    return null;
  }

  return findUserById(userId);
});
