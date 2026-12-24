import { applyChanges } from './records';

describe('applyChanges', () => {
  const record = () => ({ name: 'Old', note: 'Keep', images: ['a', 'b'] });

  it('keeps values that are not given', () => {
    expect(applyChanges(record(), { name: 'New', note: undefined })).toMatchObject({
      name: 'New',
      note: 'Keep',
    });
  });

  it('empties a value that is null', () => {
    expect(applyChanges(record(), { note: null }).note).toBeNull();
  });

  it('replaces a list with a shorter one', () => {
    expect(applyChanges(record(), { images: ['c'] }).images).toEqual(['c']);
  });
});
