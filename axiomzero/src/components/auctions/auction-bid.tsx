"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { readLotBids } from "@/lib/auctions/client";
import { resolveBidAt } from "@/lib/auctions/types";
import { shortenAddress } from "@/lib/utils";
import { ChainTime, Price } from "./auction-display";
import { ChainLink } from "./auction-wallet";
import styles from "./auction.module.css";

export function raisePercent(amount: bigint, previous: bigint) {
  if (previous <= 0n || amount <= previous) return null;
  const basisPoints = ((amount - previous) * 10_000n) / previous;
  return `${(Number(basisPoints) / 100).toFixed(2)}%`;
}

export function AuctionBidView({
  tokenId,
  seq,
}: {
  tokenId: number;
  seq: number;
}) {
  const query = useQuery({
    queryKey: ["auction", "lot-bids", tokenId],
    queryFn: () => readLotBids(tokenId),
    refetchInterval: 15_000,
    retry: 1,
  });
  const lotLink = (
    <Link className={styles.textLink} href={`/auctions/${tokenId}`}>
      View the full auction
    </Link>
  );
  const resolved = query.data ? resolveBidAt(query.data.bids, seq) : null;
  return (
    <section className={styles.history} aria-labelledby="bid-title">
      <h2 id="bid-title">
        {resolved ? `Bid ${seq} of ${resolved.count}` : `Bid ${seq}`}
      </h2>
      {query.isPending && <p role="status">Reading confirmed bids…</p>}
      {(query.isError || query.data === null) && (
        <div className={styles.notice} role="alert">
          The bid record could not be read.{" "}
          <button type="button" onClick={() => void query.refetch()}>
            Try again
          </button>
        </div>
      )}
      {query.data &&
        (resolved ? (
          <BidRecord
            tokenId={tokenId}
            resolved={resolved}
            settled={query.data.record.settled}
          />
        ) : (
          <p>
            This auction has {query.data.bids.length} confirmed{" "}
            {query.data.bids.length === 1 ? "bid" : "bids"}; there is no bid{" "}
            {seq}. {lotLink}
          </p>
        ))}
      {resolved && <p>{lotLink}</p>}
    </section>
  );
}

type Resolved = NonNullable<
  ReturnType<
    typeof resolveBidAt<
      NonNullable<Awaited<ReturnType<typeof readLotBids>>>["bids"][number]
    >
  >
>;

function BidRecord({
  tokenId,
  resolved,
  settled,
}: {
  tokenId: number;
  resolved: Resolved;
  settled: boolean;
}) {
  const { bid, previous, raisedBy } = resolved;
  const percent = previous && raisePercent(bid.amount, previous.bid.amount);
  const standing = raisedBy
    ? "Later outbid"
    : settled
      ? "Won the auction"
      : "Current leading bid";
  const neighbour = (target: { seq: number }, label: string) => (
    <Link
      className={styles.textLink}
      href={`/auctions/${tokenId}/bid/${target.seq}`}
    >
      {label} {target.seq}
    </Link>
  );
  return (
    <>
      <ol className={styles.bidList}>
        <li>
          <div>
            <strong title={bid.bidder}>
              <Link
                className={styles.textLink}
                href={`/auctions/collector/${bid.bidder}`}
              >
                {shortenAddress(bid.bidder)}
              </Link>
            </strong>
            <span>
              <ChainLink hash={bid.hash}>
                Block {String(bid.blockNumber)}
              </ChainLink>
            </span>
          </div>
          <Price wei={bid.amount} />
        </li>
      </ol>
      <p>
        Placed <ChainTime timestamp={bid.timestamp} /> during cycle{" "}
        {String(bid.roundNum)}. Standing: {standing}.
      </p>
      {previous ? (
        <p>
          Raised {neighbour(previous, "bid")} (<Price wei={previous.bid.amount} />
          ){percent && <> by {percent}</>}.
        </p>
      ) : (
        <p>Opening bid of this auction.</p>
      )}
      {raisedBy && (
        <p>
          Outdone by {neighbour(raisedBy, "bid")} (
          <Price wei={raisedBy.bid.amount} />
          ).
        </p>
      )}
      {bid.ethPaid !== bid.amount && (
        <p>
          ETH sent with this bid: <Price wei={bid.ethPaid} /> — the bidder
          topped up an earlier leading position.
        </p>
      )}
    </>
  );
}
