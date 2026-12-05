import { NavigationError } from '@angular/router';
import { reloadOnStaleChunk } from './stale-chunk';

const fail = (url: string, message: string) => new NavigationError(1, url, new TypeError(message));

describe('reloadOnStaleChunk', () => {
  beforeEach(() => sessionStorage.clear());

  it('loads the address afresh when a chunk of the old build is gone', () => {
    const assign = jest.fn();
    reloadOnStaleChunk(fail('/signup', 'Failed to fetch dynamically imported module: https://x/chunk-A.js'), assign);
    expect(assign).toHaveBeenCalledWith('/signup');
  });

  it('reloads an address only once, so a chunk that is really missing cannot loop', () => {
    const assign = jest.fn();
    reloadOnStaleChunk(fail('/signup', 'Importing a module script failed.'), assign);
    reloadOnStaleChunk(fail('/signup', 'Importing a module script failed.'), assign);
    expect(assign).toHaveBeenCalledTimes(1);
  });

  it('leaves other navigation errors alone', () => {
    const assign = jest.fn();
    reloadOnStaleChunk(fail('/firms/1', 'Http failure response: 500'), assign);
    expect(assign).not.toHaveBeenCalled();
  });
});
