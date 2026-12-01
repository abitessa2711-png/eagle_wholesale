import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://osurztwmfayhwzfvtgqp.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_5cSFBBZwKRPoj8i-yewp6g_TJgWo4lk'

let supabase = null

try {
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  }
} catch (e) {
  console.warn('Supabase initialization fallback:', e)
}

// Real sync health (read by the UI so a broken connection is never hidden)
export const syncHealth = { lastError: null, writeError: null }

// Helper to prevent network calls from hanging indefinitely (mobile networks can be slow)
const withTimeout = (promise, ms = 10000) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Supabase request timeout')), ms))
  ])
}

// Runs one Supabase call; returns data on success, null on failure (and records why)
const run = async (label, table, makeRequest) => {
  try {
    if (!supabase) {
      syncHealth.lastError = 'Supabase not configured'
      if (label !== 'fetch') syncHealth.writeError = 'Supabase not configured'
      return null
    }
    const { data, error } = await withTimeout(makeRequest())
    if (error) {
      console.warn(`Supabase ${label} error for ${table}:`, error.message)
      syncHealth.lastError = error.message
      if (label !== 'fetch') syncHealth.writeError = error.message
      return null
    }
    syncHealth.lastError = null
    // Deletes return null data on success, so normalise to a truthy value
    return data === null || data === undefined ? [] : data
  } catch (err) {
    console.warn(`Supabase ${label} exception for ${table}:`, err.message)
    syncHealth.lastError = err.message
    if (label !== 'fetch') syncHealth.writeError = err.message
    return null
  }
}

// Helper functions for data sync
export const fetchSupabaseData = (table) =>
  run('fetch', table, () => supabase.from(table).select('*'))

export const insertSupabaseRecord = (table, record) =>
  run('insert', table, () => supabase.from(table).insert([record]).select())

export const upsertSupabaseRecords = (table, records) =>
  run('upsert', table, () => supabase.from(table).upsert(records, { onConflict: 'id' }).select())

export const updateSupabaseRecord = (table, id, updates) =>
  run('update', table, () => supabase.from(table).update(updates).eq('id', id).select())

export const deleteSupabaseRecord = (table, id) =>
  run('delete', table, () => supabase.from(table).delete().eq('id', id))

export const clearSupabaseTable = (table) =>
  run('clear', table, () => supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000'))

export { supabase }
export default supabase
