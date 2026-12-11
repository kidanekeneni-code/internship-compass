import { DemoUser } from '../types';
import { loadDemoUser, saveDemoUser } from '../utils/storage';
import { supabase } from './supabaseClient';

export interface AuthActionResult {
  mode: 'supabase' | 'demo';
  user: DemoUser | null;
  error?: string;
  notice?: string;
}

export interface SignUpInput {
  name: string;
  email: string;
  password?: string;
  university: string;
}

export interface SignInInput {
  email: string;
  password?: string;
}

function toDemoUserFromMetadata(
  email: string,
  metadata?: Record<string, unknown>,
  id?: string
): DemoUser {
  const metaName =
    typeof metadata?.full_name === 'string' && metadata.full_name.trim()
      ? metadata.full_name.trim()
      : email.split('@')[0] || 'Student';
  const metaUni =
    typeof metadata?.university === 'string' && metadata.university.trim()
      ? metadata.university.trim()
      : 'Ethiopian University';
  return {
    id,
    name: metaName,
    email,
    university: metaUni,
    signedInAt: new Date().toISOString().slice(0, 10),
  };
}

export async function signUpWithFallback(input: SignUpInput): Promise<AuthActionResult> {
  const cleanedEmail = input.email.trim();
  const cleanedName = input.name.trim() || cleanedEmail.split('@')[0] || 'Student';
  const cleanedUniversity = input.university.trim() || 'Ethiopian University';

  if (supabase) {
    if (!input.password || input.password.length < 6) {
      return {
        mode: 'supabase',
        user: null,
        error: 'Please enter a password of at least 6 characters.',
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanedEmail,
      password: input.password,
      options: {
        data: {
          full_name: cleanedName,
          university: cleanedUniversity,
        },
      },
    });

    if (error) {
      return { mode: 'supabase', user: null, error: error.message };
    }

    const userRecord = data.user
      ? toDemoUserFromMetadata(
          data.user.email || cleanedEmail,
          data.user.user_metadata,
          data.user.id
        )
      : null;

    if (userRecord && data.session) {
      saveDemoUser(userRecord);
    }

    return {
      mode: 'supabase',
      user: data.session ? userRecord : null,
      notice: data.session
        ? undefined
        : 'Account created. Please check your email inbox to confirm your address before signing in.',
    };
  }

  const localUser: DemoUser = {
    name: cleanedName,
    email: cleanedEmail || 'student@example.edu.et',
    university: cleanedUniversity,
    signedInAt: new Date().toISOString().slice(0, 10),
  };
  saveDemoUser(localUser);
  return { mode: 'demo', user: localUser };
}

export async function signInWithFallback(input: SignInInput): Promise<AuthActionResult> {
  const cleanedEmail = input.email.trim();

  if (supabase) {
    if (!input.password) {
      return {
        mode: 'supabase',
        user: null,
        error: 'Please enter your password.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanedEmail,
      password: input.password,
    });

    if (error) {
      return { mode: 'supabase', user: null, error: error.message };
    }

    const userRecord = data.user
      ? toDemoUserFromMetadata(
          data.user.email || cleanedEmail,
          data.user.user_metadata,
          data.user.id
        )
      : null;
    if (userRecord) {
      saveDemoUser(userRecord);
    }
    return { mode: 'supabase', user: userRecord };
  }

  const localUser: DemoUser = {
    name: cleanedEmail.split('@')[0] || 'Student',
    email: cleanedEmail || 'student@example.edu.et',
    university: 'Ethiopian University',
    signedInAt: new Date().toISOString().slice(0, 10),
  };
  saveDemoUser(localUser);
  return { mode: 'demo', user: localUser };
}

export async function signOutWithFallback(): Promise<{ mode: 'supabase' | 'demo' }> {
  if (supabase) {
    await supabase.auth.signOut();
    saveDemoUser(null);
    return { mode: 'supabase' };
  }
  saveDemoUser(null);
  return { mode: 'demo' };
}

export async function getSessionWithFallback(): Promise<AuthActionResult> {
  if (supabase) {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      return { mode: 'supabase', user: null, error: error.message };
    }
    if (!data.session?.user) {
      return { mode: 'supabase', user: null };
    }
    const userRecord = toDemoUserFromMetadata(
      data.session.user.email || '',
      data.session.user.user_metadata,
      data.session.user.id
    );
    return { mode: 'supabase', user: userRecord };
  }

  return { mode: 'demo', user: loadDemoUser() };
}
