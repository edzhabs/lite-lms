import { expect, test, type Page } from '@playwright/test';
import {
  createElapsedFixture,
  demoPassword,
  reason,
  removeFixtures,
  signupEmail,
  studentDemoPassword,
} from '../local';

const password = studentDemoPassword;
const bookingReason = 'Booking ' + reason;

async function signIn(page: Page, account: 'student1' | 'student2' | 'admin') {
  const email = account + '@example.com';
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(demoPassword(email));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(account === 'admin' ? '/admin' : '/dashboard');
}

async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/login');
}

test.beforeAll(async ({ browser }) => {
  const id = createElapsedFixture();
  const page = await browser.newPage();
  try {
    await signIn(page, 'student1');
    // Prove the server uses this local database before submitting any bookings or signups.
    await expect(
      page.getByRole('listitem').filter({ hasText: reason }).getByRole('link'),
    ).toHaveAttribute('href', new RegExp(id));
  } finally {
    await page.close();
  }
});

test.afterAll(() => removeFixtures());

test('a new student can sign up and sign out, and protected pages require login', async ({
  page,
}) => {
  await page.goto('/admin');
  await expect(page).toHaveURL('/login');
  await page.getByLabel('Email address').fill(signupEmail);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Invalid email or password.')).toBeVisible();

  await page.getByRole('link', { name: 'Sign up' }).click();
  await expect(page.getByRole('heading', { name: 'Create an account' })).toBeVisible();
  await page.getByLabel('Email address').fill(signupEmail);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('No consultations yet')).toBeVisible();
  await signOut(page);
  await page.goto('/dashboard');
  await expect(page).toHaveURL('/login');
});

test('a student can complete and reopen an elapsed consultation', async ({ page }) => {
  await signIn(page, 'student1');
  const row = page.getByRole('listitem').filter({ has: page.getByText(reason, { exact: true }) });
  await row.getByRole('button', { name: 'Mark complete' }).click();
  await expect(row.getByText('Completed')).toBeVisible();
  await row.getByRole('button', { name: 'Mark incomplete' }).click();
  await expect(row.getByText('Incomplete', { exact: true })).toBeVisible();
});

async function openBooking(page: Page, date: string, teacher: string) {
  await page.getByRole('link', { name: 'Book consultation' }).click();
  await page.getByLabel('Consultation date').fill(date);
  await page.getByLabel('Teacher').selectOption({ label: teacher });
  const times = page.getByLabel('Available time');
  await expect(times).toBeEnabled();
  return times;
}

test('booking and rescheduling reserve both people until cancellation', async ({
  page,
  browser,
}) => {
  const date = new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10);
  const first = date + 'T09:00:00.000Z';
  const second = date + 'T09:30:00.000Z';
  await signIn(page, 'student1');
  const times = await openBooking(page, date, 'Sarah Mitchell');
  await page.getByLabel('First name').fill('Alex');
  await page.getByLabel('Last name').fill('Taylor');
  await page.getByLabel('Reason for consultation').fill(bookingReason);
  await times.selectOption(first);
  await page.getByRole('button', { name: 'Book consultation' }).click();
  const row = page.getByRole('listitem').filter({ hasText: bookingReason });
  await expect(row.locator('time')).toHaveAttribute('datetime', first);
  await expect(row.getByRole('button', { name: 'Mark complete' })).toHaveCount(0);
  await row.getByRole('link', { name: 'Reschedule' }).click();
  await times.selectOption(second);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(row.locator('time')).toHaveAttribute('datetime', second);

  const other = await browser.newPage();
  try {
    await signIn(other, 'student2');
    await expect(other.getByText('Discuss research methods')).toBeVisible();
    await expect(other.getByText(bookingReason)).toHaveCount(0);
    const teacherTimes = await openBooking(other, date, 'Sarah Mitchell');
    const studentTimes = await openBooking(page, date, 'James Wilson');
    for (const slots of [teacherTimes, studentTimes]) {
      await slots.selectOption(first);
      await expect(slots.locator(`option[value="${second}"]`)).toHaveCount(0);
    }
    await page.goto('/dashboard');
    await row.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Cancel consultation' }).click();
    await expect(row.getByText('Cancelled')).toBeVisible();
    await expect(row.getByRole('button')).toHaveCount(0);
    await other.goto('/dashboard');
    await (await openBooking(other, date, 'Sarah Mitchell')).selectOption(second);
  } finally {
    await other.close();
  }
});

test('admin sees both students read-only and switching accounts clears private data', async ({
  page,
}) => {
  await signIn(page, 'admin');
  await page.goto('/dashboard');
  await expect(page).toHaveURL('/admin');
  const rows = page.getByRole('listitem');
  await expect(rows.filter({ hasText: 'Review my essay outline' })).toContainText('Alex Taylor');
  await expect(rows.filter({ hasText: 'Discuss research methods' })).toContainText('Sam Lee');
  await expect(rows.getByRole('button')).toHaveCount(0);
  await expect(rows.getByRole('link')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Book consultation' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Cancelled' }).click();
  await expect(page.getByText('Check my project proposal')).toBeVisible();
  await expect(page.getByText('Discuss research methods')).toHaveCount(0);
  await signOut(page);
  await signIn(page, 'student2');
  await expect(page.getByText('Discuss research methods')).toBeVisible();
  await expect(page.getByText('Review my essay outline')).toHaveCount(0);
  await page.goto('/admin');
  await expect(page).toHaveURL('/dashboard');
});
