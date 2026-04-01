const GRAPHQL_ENDPOINT = "/api/graphql"

export const GET_MARKETPLACE_DATA = `
  query GetMarketplaceData {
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
    allItemCanceleds(orderBy: [BLOCK_NUMBER_DESC]) {
      nodes {
        nftAddress
        tokenId
        blockNumber
      }
    }
    allItemBoughts(orderBy: [BLOCK_NUMBER_DESC]) {
      nodes {
        nftAddress
        tokenId
        blockNumber
        price
      }
    }
  }
`

export interface NFTItem {
  rindexerId: number
  seller: string | null
  nftAddress: string | null
  price: string | null
  tokenId: string | null
  contractAddress: string
  txHash: string
  blockNumber: string
}

export interface BoughtCancelled {
  nftAddress: string | null
  tokenId: string | null
  blockNumber?: string
  price?: string | null
}

export interface MarketplaceDataResponse {
  allItemListeds: { nodes: NFTItem[] }
  allItemCanceleds: { nodes: BoughtCancelled[] }
  allItemBoughts: { nodes: BoughtCancelled[] }
}

export async function fetchGraphQL<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  })

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }

  const json = await response.json()

  if (json.errors) {
    throw new Error(
      `GraphQL error: ${json.errors.map((e: { message?: string }) => e.message).join(", ")}`
    )
  }

  return json.data
}

function toKey(nftAddress: string | null, tokenId: string | null): string {
  return `${nftAddress ?? ""}-${tokenId ?? ""}`
}

export function filterActiveListings(
  listings: NFTItem[],
  canceled: BoughtCancelled[],
  bought: BoughtCancelled[]
): NFTItem[] {
  const canceledSet = new Set(canceled.map((c) => toKey(c.nftAddress, c.tokenId)))
  const boughtSet = new Set(bought.map((b) => toKey(b.nftAddress, b.tokenId)))

  return listings.filter((item) => {
    const key = toKey(item.nftAddress, item.tokenId)
    return !canceledSet.has(key) && !boughtSet.has(key)
  })
}
