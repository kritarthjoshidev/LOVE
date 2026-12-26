// Shared Supabase configuration for EPILOGUE Viewer (index.html) & Admin Studio (admin.html)
// NOTE: Publishable key is safe for public frontend code because RLS restricts all writes to owner_id.
window.EPILOGUE_SUPABASE = {
  url: 'https://yfnsctuohqihflmgqvra.supabase.co',
  publishableKey: 'sb_publishable_Hwp42UbCwhCOlpYx59Zdcw_jsWJi8H1',
  bucket: 'reel-media',
  table: 'reel_state',
};
