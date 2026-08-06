export const ALLOWED_SUBREDDIT = 'Veydrift';

export const isAllowedSubreddit = (subredditName: string): boolean =>
  subredditName.toLocaleLowerCase() ===
  ALLOWED_SUBREDDIT.toLocaleLowerCase();
