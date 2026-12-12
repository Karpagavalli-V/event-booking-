import { User } from '../src/models/User';

describe('User Model Schema', () => {
  it('validates a complete user and applies defaults and normalization', () => {
    const user = new User({
      name: '  Ada Lovelace  ',
      email: '  Ada.Lovelace@Example.COM  ',
      password: 'hashed-password-value',
    });

    const validationError = user.validateSync();

    expect(validationError).toBeUndefined();
    expect(user.name).toBe('Ada Lovelace');
    expect(user.email).toBe('ada.lovelace@example.com');
    expect(user.role).toBe('user');
  });

  it('requires name, email, and password', () => {
    const user = new User({});
    const validationError = user.validateSync();

    expect(validationError).toBeDefined();
    expect(validationError?.errors.name).toBeDefined();
    expect(validationError?.errors.email).toBeDefined();
    expect(validationError?.errors.password).toBeDefined();
  });

  it('rejects short names, invalid emails, and unsupported roles', () => {
    const user = new User({
      name: 'A',
      email: 'not-an-email',
      password: 'hashed-password-value',
      role: 'superadmin',
    });

    const validationError = user.validateSync();

    expect(validationError).toBeDefined();
    expect(validationError?.errors.name).toBeDefined();
    expect(validationError?.errors.email).toBeDefined();
    expect(validationError?.errors.role).toBeDefined();
  });

  it('omits password and __v when serialized to JSON', () => {
    const user = new User({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'secret-hashed-value',
    });

    const json = user.toJSON() as unknown as Record<string, unknown>;

    expect(json.id).toBeDefined();
    expect(json.name).toBe('Grace Hopper');
    expect(json.email).toBe('grace@example.com');
    expect(json.role).toBe('user');
    expect(json.password).toBeUndefined();
    expect(json.__v).toBeUndefined();
  });
});
