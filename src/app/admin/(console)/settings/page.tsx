import { asc } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/admin/format";
import { PageHeader, Section } from "../../_components/bits";
import { ActionButton, ActionForm, Toggle } from "../../_components/ui";
import {
  addAdmin,
  changePassword,
  removeAdmin,
  saveAnnouncement,
  saveCheckoutMessage,
  saveCheckoutNotes,
  saveNotifyEmails,
  setAnnouncementEnabled,
  setCheckoutEnabled,
} from "./actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const me = await requireAdmin();
  const [s, admins] = await Promise.all([getSettings(), db.select().from(adminUsers).orderBy(asc(adminUsers.createdAt))]);

  return (
    <div>
      <PageHeader title="Settings" intro="The switches and wording for the whole website." />
      <div className="space-y-5">
        <Section
          title="Online ordering"
          aside={<Toggle checked={s.checkoutEnabled} size="lg" label="Take orders online" action={setCheckoutEnabled} />}
        >
          <p className={`mb-4 rounded-lg px-3.5 py-2.5 text-[0.95rem] ${s.checkoutEnabled ? "bg-leaf-soft text-leaf" : "bg-[#fbeaea] text-[#a12626]"}`}>
            {s.checkoutEnabled
              ? "On — customers can order and pay on the website."
              : "Off — customers can browse, but can't pay. They see your message below instead."}
          </p>
          <p className="mb-4 text-[0.95rem] text-muted">Switch this off when you&apos;re away or fully booked. Nothing else on the site changes.</p>
          <ActionForm action={saveCheckoutMessage} submitLabel="Save message">
            <label className="label" htmlFor="closed-msg">Message customers see while ordering is off</label>
            <textarea id="closed-msg" name="checkoutClosedMessage" className="field" rows={3} defaultValue={s.checkoutClosedMessage} maxLength={500} />
          </ActionForm>
        </Section>

        <Section
          title="Announcement bar"
          aside={<Toggle checked={s.announcementEnabled} size="lg" label="Show the announcement bar" action={setAnnouncementEnabled} />}
        >
          <p className="mb-4 text-[0.95rem] text-muted">A thin strip across the very top of every page — good for holiday deadlines or &ldquo;back on Sunday&rdquo;.</p>
          <ActionForm action={saveAnnouncement} submitLabel="Save announcement">
            <label className="label" htmlFor="announcement">Announcement</label>
            <input id="announcement" name="announcement" className="field" defaultValue={s.announcement} maxLength={200} placeholder="e.g. Order by Sunday for delivery before Rosh Hashana" />
            <p className="hint mt-1">Keep it to one short line. It only shows while the switch above is on.</p>
          </ActionForm>
        </Section>

        <Section title="Where order emails go">
          <p className="mb-4 text-[0.95rem] text-muted">Each new order and contact message is emailed to these addresses. For more than one, separate them with commas.</p>
          <ActionForm action={saveNotifyEmails}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="emails-il">Israel shop</label>
                <input id="emails-il" name="notifyEmailsIL" className="field" defaultValue={s.notifyEmailsIL} placeholder="you@example.com" autoCapitalize="none" autoCorrect="off" />
              </div>
              <div>
                <label className="label" htmlFor="emails-us">USA shop</label>
                <input id="emails-us" name="notifyEmailsUS" className="field" defaultValue={s.notifyEmailsUS} placeholder="you@example.com" autoCapitalize="none" autoCorrect="off" />
              </div>
            </div>
          </ActionForm>
        </Section>

        <Section title="Notes at checkout">
          <p className="mb-4 text-[0.95rem] text-muted">Shown next to the pay button — delivery times, what happens if nobody&apos;s home.</p>
          <ActionForm action={saveCheckoutNotes}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="note-il">Israel shop</label>
                <textarea id="note-il" name="checkoutNoteIL" className="field" rows={4} defaultValue={s.checkoutNoteIL} maxLength={600} />
              </div>
              <div>
                <label className="label" htmlFor="note-us">USA shop</label>
                <textarea id="note-us" name="checkoutNoteUS" className="field" rows={4} defaultValue={s.checkoutNoteUS} maxLength={600} />
              </div>
            </div>
          </ActionForm>
        </Section>

        <Section title="Your password">
          <ActionForm action={changePassword} submitLabel="Change password" resetOnSuccess>
            <div className="grid max-w-md gap-4">
              <div>
                <label className="label" htmlFor="pw-current">Current password</label>
                <input id="pw-current" name="current" type="password" className="field" autoComplete="current-password" required />
              </div>
              <div>
                <label className="label" htmlFor="pw-next">New password</label>
                <input id="pw-next" name="next" type="password" className="field" autoComplete="new-password" minLength={10} required />
                <p className="hint mt-1">At least 10 characters. A few unrelated words works well.</p>
              </div>
              <div>
                <label className="label" htmlFor="pw-again">New password again</label>
                <input id="pw-again" name="again" type="password" className="field" autoComplete="new-password" minLength={10} required />
              </div>
            </div>
          </ActionForm>
        </Section>

        <Section title="Who can log in">
          <ul className="mb-6 divide-y divide-line rounded-xl border border-line">
            {admins.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                <div className="min-w-0">
                  <div className="font-medium">
                    {a.name} {a.id === me.id && <span className="badge badge-green ml-1">You</span>}
                  </div>
                  <div className="break-all text-sm text-muted">{a.email}</div>
                  <div className="text-sm text-muted">{a.lastLoginAt ? `Last logged in ${formatDateTime(a.lastLoginAt)}` : "Hasn't logged in yet"}</div>
                </div>
                {a.id !== me.id && (
                  <ActionButton action={removeAdmin.bind(null, a.id)} confirm={`Remove ${a.name}? They won't be able to log in any more.`} className="btn btn-ghost btn-sm text-[#a12626]">
                    Remove
                  </ActionButton>
                )}
              </li>
            ))}
          </ul>
          <h3 className="mb-3 font-display text-xl">Give someone else a login</h3>
          <ActionForm action={addAdmin} submitLabel="Add login" submitClass="btn btn-outline" resetOnSuccess>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="adm-name">Name</label>
                <input id="adm-name" name="name" className="field" maxLength={80} required />
              </div>
              <div>
                <label className="label" htmlFor="adm-email">Email</label>
                <input id="adm-email" name="email" type="email" className="field" autoComplete="off" required />
              </div>
              <div>
                <label className="label" htmlFor="adm-pw">Password for them</label>
                <input id="adm-pw" name="password" type="text" className="field" autoComplete="off" minLength={10} required />
              </div>
            </div>
            <p className="hint mt-2">They can see and change everything you can. Tell them the password privately; they can change it here after logging in.</p>
          </ActionForm>
        </Section>
      </div>
    </div>
  );
}
