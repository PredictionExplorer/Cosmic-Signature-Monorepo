import { notFound } from "next/navigation";
import { AuctionBidView } from "@/components/auctions/auction-bid";
import {
  AuctionNav,
  AuctionTerms,
} from "@/components/auctions/auction-display";
import styles from "@/components/auctions/auction.module.css";
import { readLot } from "@/lib/auctions/client";
import { auctionConfigured } from "@/lib/auctions/config";
import { buildPageMetadata } from "@/lib/seo/metadata";

type BidPageProps = { params: Promise<{ tokenId: string; seq: string }> };
export const dynamic = "force-dynamic";

function lotId(value: string) {
  if (!/^(0|[1-9]\d*)$/.test(value) || !Number.isSafeInteger(Number(value)))
    notFound();
  return Number(value);
}

// Bids are numbered from 1, the opening bid.
function bidSeq(value: string) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)))
    notFound();
  return Number(value);
}

export async function generateMetadata({ params }: BidPageProps) {
  const { tokenId, seq } = await params;
  const id = lotId(tokenId);
  const position = bidSeq(seq);
  return buildPageMetadata({
    title: `Bid ${position} · Cosmic Signature #${id} auction`,
    description: `Permanent record of bid ${position} in the on-chain auction of Cosmic Signature #${id}.`,
    path: `/auctions/${id}/bid/${position}`,
  });
}

export default async function BidPage({ params }: BidPageProps) {
  const { tokenId, seq } = await params;
  const id = lotId(tokenId);
  const position = bidSeq(seq);
  if (!auctionConfigured) notFound();
  const lot = await readLot(id);
  if (!lot) notFound();
  return (
    <div className={styles.shell} data-accent="chartreuse">
      <AuctionNav detail />
      <header className={styles.lotHead}>
        <div>
          <p className={styles.kicker}>
            Cosmic Signature · Cycle {String(lot.lot.roundNum)}
          </p>
          <h1>
            Bid {position} · Signature #{id}
          </h1>
        </div>
      </header>
      <AuctionBidView tokenId={id} seq={position} />
      <AuctionTerms />
    </div>
  );
}
