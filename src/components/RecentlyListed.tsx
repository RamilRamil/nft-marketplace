"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import NFTBox from "./NFTBox"
import {
    fetchGraphQL,
    GET_MARKETPLACE_DATA,
    filterActiveListings,
    type BoughtCancelled,
    type NFTItem,
} from "@/lib/graphql"

const GET_RECENT_NFTS = `
    query GetRecentNFTs {
        allItemListeds(first: 20, orderBy: [BLOCK_NUMBER_DESC, TX_INDEX_DESC]) {
            nodes {
                rindexerId
                seller
                nftAddress
                price
                tokenId
                contractAddress
                txHash
                blockNumber
            }
        }
    }
`

interface NFTQueryResponce {
    data: {
        allItemListeds: { 
            nodes: NFTItem[] 
        },
        allItemCanceleds: { 
            nodes: BoughtCancelled[] 
        },
        allItemBoughts: { 
            nodes: BoughtCancelled[] 
        }
    }
}

async function fetchNFTs(): Promise<NFTQueryResponce> {
    const response = await fetch("/api/graphql", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            query: GET_RECENT_NFTS,
        }),
    })
    return response.json()
}

function useRecentlyListedNFTs() {
    const { data, isLoading, error } = useQuery<NFTQueryResponce>({
        queryKey: ["recentlyListedNFTs"],
        queryFn: fetchNFTs,
    })

    const nftDataList = useMemo(() => {
        if (!data) return []
        const boughtNFTs = new Set<string>()
        const canceledNFTs = new Set<string>()

        data.data.allItemBoughts.nodes.forEach((item) => {
            boughtNFTs.add(`${item.nftAddress}-${item.tokenId}`)
        })

        data.data.allItemCanceleds.nodes.forEach((item) => {
            canceledNFTs.add(`${item.nftAddress}-${item.tokenId}`)
        })

        const availableNFTs = data.data.allItemListeds.nodes.filter((item) => {
            if (!item.nftAddress || !item.tokenId) return false
            const key = `${item.nftAddress}-${item.tokenId}`
            return !boughtNFTs.has(key) && !canceledNFTs.has(key)
        })

        const recentListedNFTs = availableNFTs.slice(0, 200)

        return recentListedNFTs.map(nft => ({
            tokenId: nft.tokenId ?? "0",
            contractAddress: nft.nftAddress ?? "",
            price: nft.price ?? "0",
        }))
    }, [data])

    return { nftDataList, isLoading, error }
}

function EventCard({
    nftAddress,
    tokenId,
    price,
    label,
    labelClass,
}: {
    nftAddress: string
    tokenId: string
    price?: string
    label: string
    labelClass: string
}) {
    return (
        <div className="border rounded-lg overflow-hidden shadow-md relative">
            <div className="absolute top-2 right-2 z-10">
                <span className={`px-2 py-1 rounded text-xs font-medium ${labelClass}`}>
                    {label}
                </span>
            </div>
            <NFTBox
                tokenId={tokenId}
                contractAddress={nftAddress}
                price={price ?? "0"}
            />
        </div>
    )
}

export default function RecentlyListedNFTs() {
    const {
        data: marketplaceData,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["marketplaceData"],
        queryFn: fetchMarketplaceData,
        // refetchInterval: 10000, // disabled to test approval flow
        staleTime: 5000,
    })

    const {
        activeListings,
        recentCanceled,
        recentPurchased,
    } = useMemo(() => {
        if (!marketplaceData) {
            return { activeListings: [], recentCanceled: [], recentPurchased: [] }
        }

        const { allItemListeds, allItemCanceleds, allItemBoughts } = marketplaceData

        const activeListings = filterActiveListings(
            allItemListeds.nodes,
            allItemCanceleds.nodes,
            allItemBoughts.nodes
        )

        const recentCanceled = allItemCanceleds.nodes.slice(0, 12)
        const recentPurchased = allItemBoughts.nodes.slice(0, 12)

        return { activeListings, recentCanceled, recentPurchased }
    }, [marketplaceData])

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="mt-8 text-center">
                <Link
                    href="/list-nft"
                    className="inline-block py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    List Your NFT
                </Link>
            </div>

            {error && (
                <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg">
                    Failed to load indexer data. Make sure rindexer is running (pnpm indexer).
                </div>
            )}

            {isLoading ? (
                <div className="text-center py-12">
                    <span className="animate-pulse">Loading...</span>
                </div>
            ) : (
                <>
                    <h2 className="text-2xl font-bold mb-6">Recently Listed NFTs</h2>
                    <p className="text-sm text-gray-600 mb-4">
                        Active listings only (excludes canceled and sold)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-12">
                        {activeListings.length ? (
                            activeListings.map((item) => (
                                <Link
                                    key={`listed-${item.rindexerId}`}
                                    href={`/buy-nft/${item.nftAddress}/${item.tokenId}`}
                                >
                                    <NFTBox
                                        tokenId={item.tokenId ?? "0"}
                                        contractAddress={item.nftAddress ?? ""}
                                        price={item.price ?? "0"}
                                    />
                                </Link>
                            ))
                        ) : (
                            <p className="col-span-full text-gray-500">No active listings</p>
                        )}
                    </div>

                    <h2 className="text-2xl font-bold mb-6">Recently Canceled</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-12">
                        {recentCanceled.length ? (
                            recentCanceled.map((item, i) => (
                                <EventCard
                                    key={`canceled-${item.nftAddress}-${item.tokenId}-${i}`}
                                    nftAddress={item.nftAddress ?? ""}
                                    tokenId={item.tokenId ?? "0"}
                                    label="Canceled"
                                    labelClass="bg-gray-200 text-gray-800"
                                />
                            ))
                        ) : (
                            <p className="col-span-full text-gray-500">No cancelations yet</p>
                        )}
                    </div>

                    <h2 className="text-2xl font-bold mb-6">Recently Purchased</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                        {recentPurchased.length ? (
                            recentPurchased.map((item, i) => (
                                <EventCard
                                    key={`bought-${item.nftAddress}-${item.tokenId}-${i}`}
                                    nftAddress={item.nftAddress ?? ""}
                                    tokenId={item.tokenId ?? "0"}
                                    price={item.price ?? undefined}
                                    label="Sold"
                                    labelClass="bg-green-200 text-green-800"
                                />
                            ))
                        ) : (
                            <p className="col-span-full text-gray-500">No purchases yet</p>
                        )}
                    </div>
                </>
            )}
        </div>
    )
}

async function fetchMarketplaceData() {
    return fetchGraphQL<{
        allItemListeds: { nodes: NFTItem[] }
        allItemCanceleds: { nodes: BoughtCancelled[] }
        allItemBoughts: { nodes: BoughtCancelled[] }
    }>(GET_MARKETPLACE_DATA)
}
