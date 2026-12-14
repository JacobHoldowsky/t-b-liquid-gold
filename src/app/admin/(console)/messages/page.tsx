import { asc, desc } from "drizzle-orm";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, timeAgo, whatsappLink } from "@/lib/admin/format";
import { Empty, PageHeader, RegionFlag } from "../../_components/bits";
import { ActionButton } from "../../_components/ui";
import { deleteMessage, setMessageRead } from "./actions";

export const metadata = { title: "Messages" };

const topicLabel: Record<string, string> = { wholesale: "Wholesale", corporate: "Corporate gifts" };

export default async function MessagesPage() {
  await requireAdmin();
  const list = await db.select().from(messages).orderBy(asc(messages.read), desc(messages.createdAt)).limit(300);
  const unread = list.filter((m) => !m.read).length;

  return (
    <div>
      <PageHeader
        title="Messages"
        intro={
          unread
            ? `${unread} new ${unread === 1 ? "message" : "messages"} from the website's contact forms. Mark each one as dealt with when you've replied.`
            : "Everything sent through the website's contact forms lands here."
        }
      />
      {list.length === 0 ? (
        <Empty>No messages yet. When someone writes to you through the website, it will show up here.</Empty>
      ) : (
        <ul className="space-y-3">
          {list.map((m) => {
            const wa = m.phone ? whatsappLink(m.phone, m.region) : null;
            const subject = encodeURIComponent("Re: your message to TandBee Liquid Gold");
            return (
              <li key={m.id} className={`card p-4 sm:p-5 ${m.read ? "opacity-80" : "border-l-4 border-l-burgundy"}`}>
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold">{m.name}</span>
                    {!m.read && <span className="badge badge-burgundy">New</span>}
                    {topicLabel[m.topic] && <span className="badge badge-gold">{topicLabel[m.topic]}</span>}
                    <RegionFlag region={m.region} />
                  </div>
                  <time className="text-sm text-muted" title={formatDateTime(m.createdAt)}>
                    {timeAgo(m.createdAt)}
                  </time>
                </div>
                <div className="mt-1 break-words text-sm text-muted">
                  {m.email}
                  {m.phone ? ` · ${m.phone}` : ""}
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-[0.98rem] leading-relaxed">{m.body}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a href={`mailto:${m.email}?subject=${subject}`} className="btn btn-primary btn-sm">
                    <Mail className="size-4" /> Reply by email
                  </a>
                  {wa && (
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                      <MessageCircle className="size-4" /> WhatsApp
                    </a>
                  )}
                  {m.phone && (
                    <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`} className="btn btn-outline btn-sm">
                      <Phone className="size-4" /> Call
                    </a>
                  )}
                  <span className="grow" />
                  <ActionButton action={setMessageRead.bind(null, m.id, !m.read)} className="btn btn-ghost btn-sm">
                    {m.read ? "Mark as new" : "Mark as dealt with"}
                  </ActionButton>
                  <ActionButton action={deleteMessage.bind(null, m.id)} confirm={`Delete the message from ${m.name}? This can't be undone.`} className="btn btn-ghost btn-sm text-[#a12626]">
                    Delete
                  </ActionButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
