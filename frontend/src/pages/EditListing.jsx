import React from 'react'
import { useParams } from 'react-router-dom'

export default function EditListing() {
  const { id } = useParams()

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-4">Edit Listing</h1>
      <p>Placeholder for editing listing <strong>{id}</strong>.</p>
    </div>
  )
}
