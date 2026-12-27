import { once } from 'events';
import { PassThrough } from 'stream';
import Get from '../src/resources/data-objects/get';

describe('streamed get responses', () => {
  const exitCode = process.exitCode;

  afterEach(() => {
    jest.restoreAllMocks();
    process.exitCode = exitCode;
  });

  it.each(['stream', 'watch'])('reports a failed --%s request once instead of rendering its fields', async (mode) => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const request = new PassThrough();
    await new Get(null).getObjects(request, {}, { [mode]: true, output: ['yaml'] });

    const end = once(request, 'end');
    request.emit('response', { statusCode: 404, statusMessage: 'Not Found' });
    request.write('{"error":"NotFound","message":"collection ');
    request.end('classes is not registered","code":0}');
    await end;

    expect(log).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith('HTTP 404: collection classes is not registered');
    expect(process.exitCode).toBe(1);
  });

  it('keeps table headers off stdout for non-JSON error responses', async () => {
    const write = jest.spyOn(process.stdout, 'write').mockReturnValue(true);
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const request = new PassThrough();
    await new Get(null).getObjects(request, {}, { stream: true, output: [] });

    const end = once(request, 'end');
    request.emit('response', { statusCode: 502, statusMessage: 'Bad Gateway' });
    request.end('<html>Bad Gateway</html>');
    await end;

    expect(write).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith('HTTP 502: Bad Gateway');
    expect(process.exitCode).toBe(1);
  });

  it('reports request errors before a response arrives', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const request = new PassThrough();
    await new Get(null).getObjects(request, {}, { stream: true, output: ['json'] });
    request.emit('error', new Error('Connection closed'));
    expect(error).toHaveBeenCalledWith('Connection closed');
    expect(process.exitCode).toBe(1);
  });

  it.each(['stream', 'watch'])('renders a successful --%s response before the stream ends', async (mode) => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const request = new PassThrough();
    await new Get(null).getObjects(request, {}, { [mode]: true, output: ['json'] });
    const object = { kind: 'DataObject', name: 'example' };
    const data = mode === 'watch' ? ['add', object] : object;

    request.emit('response', { statusCode: 200 });
    request.write('[' + JSON.stringify(data));
    expect(log).toHaveBeenCalledWith(JSON.stringify(data, null, 2));
    request.end(']');
  });
});
