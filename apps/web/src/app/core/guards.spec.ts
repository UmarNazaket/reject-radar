import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type ActivatedRouteSnapshot, provideRouter, type Route, Router, type RouterStateSnapshot, UrlTree } from '@angular/router';
import { signedOut, signedOutMatch, staffOnly } from './guards';
import { RouterTestingHarness } from '@angular/router/testing';
import { Session } from './session';

/** A promise that never settles: the API asleep on Render's free tier, still starting. */
const asleep = () => new Promise<never>(() => undefined);
const flush = () => new Promise((resolve) => setTimeout(resolve));

const setup = (load: () => Promise<unknown>, mayBeSignedIn: boolean) => {
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: Session, useValue: { load: jest.fn(load), mayBeSignedIn: () => mayBeSignedIn } }] });
  const router = TestBed.inject(Router);
  const navigate = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  return { router, navigate, session: TestBed.inject(Session) as unknown as { load: jest.Mock } };
};

describe('staffOnly', () => {
  const run = (me: unknown) => {
    setup(() => Promise.resolve(me), true);
    return TestBed.runInInjectionContext(() => staffOnly({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)) as Promise<boolean | UrlTree>;
  };

  it('lets a platform admin in', async () => {
    expect(await run({ user: { isPlatformAdmin: true } })).toBe(true);
  });

  it('shows anyone else the page-not-found screen', async () => {
    const result = await run({ user: { isPlatformAdmin: false } });
    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/not-found');
  });
});

describe('signedOutMatch', () => {
  const run = (load: () => Promise<unknown>, mayBeSignedIn = true) => {
    const ctx = setup(load, mayBeSignedIn);
    return { ...ctx, result: TestBed.runInInjectionContext(() => signedOutMatch({} as Route, [])) as Promise<boolean> };
  };

  it('shows the landing page to a signed-out visitor, and when the API cannot say', async () => {
    expect(await run(() => Promise.resolve(null)).result).toBe(true);
    TestBed.resetTestingModule();
    expect(await run(() => Promise.reject(new Error('down'))).result).toBe(true);
  });

  it('leaves `/` to the app for anyone signed in', async () => {
    expect(await run(() => Promise.resolve({ user: { isPlatformAdmin: false } })).result).toBe(false);
  });

  it('shows the landing page at once on a browser that never signed in, without waiting for a sleeping API', async () => {
    const { result } = run(asleep, false);
    expect(await result).toBe(true);
  });

  it('still asks the API in the background, and moves someone signed in after all into the app', async () => {
    const { result, session, navigate } = run(() => Promise.resolve({ user: { isPlatformAdmin: false } }), false);
    expect(await result).toBe(true);
    await flush();
    expect(session.load).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/', { onSameUrlNavigation: 'reload' });
  });

  it('stays put when the background check finds no session', async () => {
    const { result, navigate } = run(() => Promise.resolve(null), false);
    expect(await result).toBe(true);
    await flush();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('really moves someone signed in after all from the landing page at `/` into the app', async () => {
    @Component({ template: 'landing' })
    class Landing {}
    @Component({ template: 'app' })
    class Home {}
    // The API wakes after the landing page has shown, and loading the session sets the mark.
    let marked = false;
    let wake!: () => void;
    const awake = new Promise<void>((resolve) => (wake = resolve));
    const load = () => awake.then(() => ((marked = true), { user: { isPlatformAdmin: false } }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', canMatch: [signedOutMatch], component: Landing },
          { path: '', component: Home },
        ]),
        { provide: Session, useValue: { load, mayBeSignedIn: () => marked } },
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    expect(harness.routeNativeElement?.textContent).toBe('landing');
    wake();
    await flush();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toBe('app');
  });
});

describe('signedOut', () => {
  const run = (load: () => Promise<unknown>, mayBeSignedIn = true) => {
    const ctx = setup(load, mayBeSignedIn);
    const state = { url: '/login?next=%2Ffirms%2F12' } as RouterStateSnapshot;
    return { ...ctx, result: TestBed.runInInjectionContext(() => signedOut({} as ActivatedRouteSnapshot, state)) as Promise<boolean | UrlTree> };
  };

  it('sends someone signed in home', async () => {
    const result = await run(() => Promise.resolve({ user: {} })).result;
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/');
  });

  it('shows the sign-in form at once on a browser that never signed in, without waiting for a sleeping API', async () => {
    expect(await run(asleep, false).result).toBe(true);
  });

  it('moves someone signed in after all home, if they are still on the sign-in page', async () => {
    const { result, router, navigate } = run(() => Promise.resolve({ user: {} }), false);
    jest.spyOn(router, 'url', 'get').mockReturnValue('/login?next=%2Ffirms%2F12');
    expect(await result).toBe(true);
    await flush();
    expect(navigate).toHaveBeenCalledWith('/', { onSameUrlNavigation: 'reload' });
  });

  it('leaves someone alone who has already moved on to another page', async () => {
    const { result, router, navigate } = run(() => Promise.resolve({ user: {} }), false);
    jest.spyOn(router, 'url', 'get').mockReturnValue('/pricing');
    expect(await result).toBe(true);
    await flush();
    expect(navigate).not.toHaveBeenCalled();
  });
});
