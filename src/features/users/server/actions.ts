'use server';

import {
  claimUsername,
  deleteUserAccountRecord,
  updateUserProfileRecord,
} from '@/features/users/server/repository';
import { PROFILE_MESSAGES, validateProfileUpdateInput } from '@/features/users/shared/profile.rules';
import { USERNAME_MESSAGES, validateUsername } from '@/features/users/shared/username.utils';
import { revalidatePath, updateTag } from 'next/cache';
import { getCurrentUser } from './service';

export type CompleteUsernameSetupResult =
  | {
      ok: true;
      username: string;
    }
  | {
      ok: false;
      message: string;
      normalizedUsername?: string;
    };

export const completeUsernameSetupAction = async (input: {
  username: string;
}): Promise<CompleteUsernameSetupResult> => {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return {
        ok: false,
        message: USERNAME_MESSAGES.authRequired,
      };
    }

    if (currentUser.username) {
      return {
        ok: true,
        username: currentUser.username,
      };
    }

    const validated = validateUsername(input.username);
    if (!validated.ok) {
      return {
        ok: false,
        message: validated.message,
        normalizedUsername: validated.normalized,
      };
    }

    const claimedUser = await claimUsername(currentUser.id, validated.normalized);
    if (!claimedUser) {
      return {
        ok: false,
        message: USERNAME_MESSAGES.taken,
        normalizedUsername: validated.normalized,
      };
    }

    if (claimedUser.username !== validated.normalized) {
      return {
        ok: false,
        message: USERNAME_MESSAGES.alreadySet,
        normalizedUsername: claimedUser.username ?? validated.normalized,
      };
    }

    const finalUsername = claimedUser.username ?? validated.normalized;
    revalidatePath('/', 'layout');

    return {
      ok: true,
      username: finalUsername,
    };
  } catch {
    return {
      ok: false,
      message: USERNAME_MESSAGES.submitFailed,
    };
  }
};

export type UpdateUserProfileResult =
  | {
      ok: true;
      profile: {
        name: string;
        bio: string | null;
        githubUrl: string | null;
        websiteUrl: string | null;
        image: string | null;
      };
    }
  | {
      ok: false;
      message: string;
    };

export const updateUserProfileAction = async (input: {
  name: string;
  bio?: string | null;
  githubUrl?: string | null;
  websiteUrl?: string | null;
  image?: string | null;
}): Promise<UpdateUserProfileResult> => {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return {
        ok: false,
        message: PROFILE_MESSAGES.authRequired,
      };
    }

    const validated = validateProfileUpdateInput(input);
    if (!validated.ok) {
      return {
        ok: false,
        message: validated.message,
      };
    }

    const updated = await updateUserProfileRecord(currentUser.id, validated.data);

    updateTag('posts');
    revalidatePath('/', 'layout');
    if (updated.username) {
      revalidatePath(`/profile/${updated.username}`);
    }

    return {
      ok: true,
      profile: {
        name: updated.name ?? validated.data.name,
        bio: updated.bio,
        githubUrl: updated.githubUrl,
        websiteUrl: updated.websiteUrl,
        image: updated.image,
      },
    };
  } catch {
    return {
      ok: false,
      message: PROFILE_MESSAGES.updateFailed,
    };
  }
};

export type DeleteUserAccountResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      message: string;
    };

export const deleteUserAccountAction = async (input: {
  confirmUsername: string;
}): Promise<DeleteUserAccountResult> => {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return {
        ok: false,
        message: PROFILE_MESSAGES.deleteAuthRequired,
      };
    }

    if (
      currentUser.username &&
      input.confirmUsername.trim().toLowerCase() !== currentUser.username.toLowerCase()
    ) {
      return {
        ok: false,
        message: PROFILE_MESSAGES.deleteConfirmMismatch,
      };
    }

    const deleted = await deleteUserAccountRecord(currentUser.id);
    if (!deleted) {
      return {
        ok: false,
        message: PROFILE_MESSAGES.deleteFailed,
      };
    }

    updateTag('posts');
    for (const postId of deleted.affectedPostIds) {
      updateTag(`post-${postId}`);
      updateTag(`post-comments-${postId}`);
    }
    revalidatePath('/', 'layout');
    if (deleted.username) {
      revalidatePath(`/profile/${deleted.username}`);
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      message: PROFILE_MESSAGES.deleteFailed,
    };
  }
};
