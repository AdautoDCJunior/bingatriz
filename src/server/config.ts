function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  mongoUrl: required('MONGO_URL'),
  sessionSecret: required('SESSION_SECRET'),
  secureCookie: process.env.SECURE_COOKIE === 'true',
};
