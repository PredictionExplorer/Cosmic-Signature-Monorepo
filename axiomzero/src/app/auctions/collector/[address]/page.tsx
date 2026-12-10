import { notFound } from "next/navigation";
import { getAddress, isAddress, zeroAddress } from "viem";
import { CollectorHistory } from "@/components/auctions/auction-collector";
import {
  AuctionNav,
  AuctionTerms,
} from "@/components/auctions/auction-display";
import styles from "@/components/auctions/auction.module.css";
import { auctionConfigured } from "@/lib/auctions/config";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { shortenAddress } from "@/lib/utils";

type CollectorBidsPageProps = { params: Promise<{ address: string }> };
export const dynamic = "force-dynamic";

function collectorAddress(value: string) {
  if (!isAddress(value)) notFound();
  const address = getAddress(value);
  if (address === zeroAddress) notFound();
  return address;
}

export async function generateMetadata({ params }: CollectorBidsPageProps) {
  const address = collectorAddress((await params).address);
  return buildPageMetadata({
    title: `Collector ${shortenAddress(address)} · auction bids`,
    description: `Every confirmed Cosmic Signature auction bid placed by wallet ${address}.`,
    path: `/auctions/collector/${address}`,
  });
}

export default async function CollectorBidsPage({
  params,
}: CollectorBidsPageProps) {
  const address = collectorAddress((await params).address);
  if (!auctionConfigured) notFound();
  return (
    <div className={styles.shell} data-accent="chartreuse">
      <AuctionNav detail />
      <header className={styles.lotHead}>
        <div>
          <p className={styles.kicker}>Cosmic Signature · Collector</p>
          <h1 title={address}>{shortenAddress(address)}</h1>
        </div>
      </header>
      <CollectorHistory address={address} />
      <AuctionTerms />
    </div>
  );
}
