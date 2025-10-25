import React from 'react'
import { useParams } from 'react-router-dom'

export default function ListingDetail() {
  const { id } = useParams()

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-4">Listing detail</h1>
      <p>This is a placeholder for the listing detail page. Listing ID: <strong>{id}</strong></p>
      <p className="text-sm text-gray-600 mt-2">Implement fetching of listing data from the API in this component.</p>
    </div>
  )
}
