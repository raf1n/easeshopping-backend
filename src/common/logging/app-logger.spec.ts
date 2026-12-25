import { AppLogger } from './app-logger';
import { runAsRequest } from './request-context';

describe('AppLogger', () => {
  const linesOf = (run: () => void): string[] => {
    const lines: string[] = [];
    const write = jest
      .spyOn(process.stdout, 'write')
      .mockImplementation((line) => !!lines.push(String(line)));
    try {
      run();
    } finally {
      write.mockRestore();
    }
    return lines;
  };

  it('writes one JSON record per line in production, with the ID of the current request', () => {
    const logger = new AppLogger(true);
    const [line] = linesOf(() => runAsRequest('request-1', () => logger.log('Saved', 'Orders')));
    expect(JSON.parse(line)).toMatchObject({ message: 'Saved', context: 'Orders', requestId: 'request-1' });
  });

  it('leaves the ID out of messages that belong to no request', () => {
    const [line] = linesOf(() => new AppLogger(true).log('Started'));
    expect(JSON.parse(line)).not.toHaveProperty('requestId');
  });

  it('writes readable text while developing', () => {
    const [line] = linesOf(() => new AppLogger(false).log('Saved'));
    expect(() => JSON.parse(line)).toThrow();
  });
});
