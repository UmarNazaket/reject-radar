import { inject } from '@angular/core';
import { type CanActivateFn, type CanMatchFn, Router } from '@angular/router';
import { Session } from './session';

/** The session, or null when the API cannot say: the sign-in page then shows why. */
const current = (session: Session) => session.load().catch(() => null);

/**
 * For a public page on a browser with no session as far as it knows: the page shows at once instead of waiting for the
 * API, which can take up to a minute to wake. The API is still asked in the background, and someone who turns out to be
 * signed in (from before this browser kept the mark) goes home, unless they have already moved on from `url`.
 */
const checkLater = (session: Session, router: Router, url: string): true => {
  const path = (u: string) => u.split(/[?#]/)[0];
  void current(session).then((me) => {
    // Reload, or a visitor already at `/` would stay on the landing page: the router ignores the same URL by default.
    if (me && path(router.url) === path(url)) void router.navigateByUrl('/', { onSameUrlNavigation: 'reload' });
  });
  return true;
};

/** Signed-in screens: a signed-out visitor goes to the sign-in page and comes back after. */
export const signedIn: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  return (await current(inject(Session))) ? true : router.createUrlTree(['/login'], { queryParams: { next: state.url } });
};

/** Sign-in screens: someone already signed in goes home. */
export const signedOut: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const session = inject(Session);
  if (!session.mayBeSignedIn()) return checkLater(session, router, state.url);
  return (await current(session)) ? router.createUrlTree(['/']) : true;
};

/** The landing page at `/`: it matches only for a signed-out visitor, so `/` stays the app for everyone signed in. */
export const signedOutMatch: CanMatchFn = async () => {
  const session = inject(Session);
  if (!session.mayBeSignedIn()) return checkLater(session, inject(Router), '/');
  return !(await current(session));
};

/** Staff screens: anyone else sees the page-not-found screen, as if the area did not exist. The API checks again. */
export const staffOnly: CanActivateFn = async () => {
  const router = inject(Router);
  return (await current(inject(Session)))?.user.isPlatformAdmin ? true : router.createUrlTree(['/not-found']);
};
