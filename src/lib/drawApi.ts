import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './supabase';

export interface DrawResponse {
  ok: boolean;
  count?: number;
  error?: string;
}

export async function invokeDrawEdgeFunction(roomId: string): Promise<DrawResponse> {
  const { data, error } = await supabase.functions.invoke('draw', {
    body: { room_id: roomId },
  });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      try {
        const body = (await error.context.json()) as { error?: string };
        return { ok: false, error: body.error || error.message };
      } catch {
        return { ok: false, error: error.message };
      }
    }
    if (error instanceof FunctionsFetchError) {
      return {
        ok: false,
        error:
          "Could not reach the 'draw' Edge Function. Deploy supabase/functions/draw/index.ts to Supabase (see SETUP.md) and try again.",
      };
    }
    return {
      ok: false,
      error: error.message || 'Could not reach the draw Edge Function. Is it deployed?',
    };
  }

  return (data ?? { ok: true }) as DrawResponse;
}
