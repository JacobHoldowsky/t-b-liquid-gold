import Image from "next/image";
import { Plus } from "lucide-react";
import type { Region } from "@/lib/region";

export function Faq({ region }: { region: Region }) {
  const items: { q: string; a: React.ReactNode }[] = [
    {
      q: "What's the hechsher?",
      a: (
        <div className="flex items-start gap-4">
          <Image src="/images/hechsher.png" alt="Vaad Hakashrus Rabbi Shmuel Weiner" width={72} height={72} className="shrink-0 rounded-lg bg-white p-1" />
          <div className="space-y-3">
            <p>
              Our honey jars are under the strict supervision of Rabbi Shmuel Weiner (Vaad Hakashrus). Other food items
              included in gift packages are under various hashgachos — each gift lists its own.
            </p>
            {region === "US" ? (
              <p>
                <strong>Note for US customers:</strong> all honey jars on the US shop are imported from Israel and are
                under the same hashgacha as in Israel. The gift packages on the US shop are not included under this
                hashgacha; each one lists the hashgacha of the items inside. Please review this before ordering to make
                sure it meets your standards of kashrus.
              </p>
            ) : null}
          </div>
        </div>
      ),
    },
    { q: "How do I store my honey?", a: <p>Store in a cool or room-temperature place for up to one year. Refrigeration is not needed.</p> },
    {
      q: "Where do you deliver?",
      a: <p>We deliver anywhere in Israel and the US. Delivery rates vary by location and are shown at checkout before you pay.</p>,
    },
    {
      q: "What's the allergy info?",
      a: <p>All of our honey flavors are dairy-free, gluten-free and nut-free. They are made in the same facility as nuts, dairy and gluten.</p>,
    },
  ];
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, i) => (
        <details key={item.q} className="group" open={i === 0}>
          <summary className="flex list-none items-center justify-between gap-4 py-5 font-display text-2xl [&::-webkit-details-marker]:hidden">
            {item.q}
            <Plus size={20} className="shrink-0 text-honey-deep transition-transform duration-300 group-open:rotate-45" />
          </summary>
          <div className="pb-6 pr-8 text-muted">{item.a}</div>
        </details>
      ))}
    </div>
  );
}
