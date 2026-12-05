import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { I18n } from './i18n';
import { Session } from './session';

const ME = { user: { locale: 'en', isPlatformAdmin: false }, org: {}, role: 'owner' };

describe('Session, the signed-in mark on this browser', () => {
  let session: Session;
  let backend: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: I18n, useValue: { locale: () => 'en', use: jest.fn() } }],
    });
    session = TestBed.inject(Session);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    jest.restoreAllMocks();
  });

  it('is unset on a browser that never signed in', () => {
    expect(session.mayBeSignedIn()).toBe(false);
  });

  it('is set once the API answers with a session', async () => {
    const load = session.load();
    backend.expectOne('/v1/me').flush(ME);
    await load;
    expect(session.mayBeSignedIn()).toBe(true);
  });

  it('is set by a sign-in', () => {
    session.start(ME as never);
    expect(session.mayBeSignedIn()).toBe(true);
  });

  it('is cleared when the API says there is no session', async () => {
    session.start(ME as never);
    session.clear();
    expect(session.mayBeSignedIn()).toBe(false);

    session.start(ME as never);
    const reload = session.reload();
    backend.expectOne('/v1/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(await reload).toBeNull();
    expect(session.mayBeSignedIn()).toBe(false);
  });

  it('counts as maybe signed in when storage is blocked, so the API is asked as before', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(session.mayBeSignedIn()).toBe(true);
  });
});
