import * as commandpost from 'commandpost';
import { RootOptions, RootArgs } from '../src/main';
import { ConfigStore } from '../src/config';
import Login from '../src/operations/login';
const keytar = require('keytar');

jest.mock('keytar', () => ({ setPath: jest.fn(), setPassword: jest.fn() }));
jest.mock('password-prompt', () => jest.fn().mockResolvedValue('prompted'));
jest.mock('@gyselroth/tubee-sdk-node', () => ({
  CoreV1Api: jest.fn(() => ({
    setDefaultAuthentication: jest.fn(),
    getV1: jest.fn().mockResolvedValue({ response: { body: { name: 'tubee' } } }),
  })),
  HttpBasicAuth: jest.fn(),
}));

async function login(...args: string[]) {
  const root = commandpost
    .create<RootOptions, RootArgs>('')
    .option('-c, --context <name>')
    .option('-f, --config <file>');
  await Login.factory(root, null);
  await commandpost.exec(root, ['node', 'tubectl', ...args]);
}

beforeEach(() => {
  jest.spyOn(ConfigStore, 'writeContext').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

it.each([
  [['login', '-u', 'alice', '-P'], 'default', 'prompted'],
  [['-c', 'staging', 'login', '-u', 'alice', '-P'], 'staging', 'prompted'],
  [['-c', 'staging', 'login', '-u', 'alice', '-p', 'provided'], 'staging', 'provided'],
  [['login', '-u', 'alice', '-p', 'provided', '-P'], 'default', 'prompted'],
] as [string[], string, string][])(
  'stores the password under the configured context for %j',
  async (args, name, password) => {
    await login(...args);

    expect(keytar.setPassword).toHaveBeenCalledTimes(1);
    expect(keytar.setPassword).toHaveBeenCalledWith('tubee', name, password);
    expect(ConfigStore.writeContext).toHaveBeenCalledWith(
      expect.any(String),
      name,
      expect.objectContaining({ username: 'alice' }),
    );
  },
);

it('does not change stored credentials when no password is supplied', async () => {
  await login('login', '-u', 'alice');

  expect(keytar.setPassword).not.toHaveBeenCalled();
});

it('does not report success if saving the password fails', async () => {
  keytar.setPassword.mockRejectedValueOnce(new Error('Keychain locked'));

  await expect(login('login', '-P')).rejects.toThrow('Keychain locked');
  expect(ConfigStore.writeContext).not.toHaveBeenCalled();
  expect(console.log).not.toHaveBeenCalled();
});
