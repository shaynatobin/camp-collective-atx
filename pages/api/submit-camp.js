import { SITE } from '../../lib/site'
import { SUBMIT_CATEGORIES } from '../../lib/submitCategories'
const BASE_ID = process.env.AIRTABLE_BASE_ID || 'appnSbd15tWgR0ssk'
const TABLE_ID = process.env.AIRTABLE_TABLE_ID || 'tblJu3iphW7Hkx76N'
const API_URL = `https://api.airtable.com/v0/${BASE_ID}/${TABLE_ID}`

// Names an older, still-open copy of the form may send.
const OLD_CATEGORY_NAMES = {
  'Arts & Creativity': 'Art & Creativity',
  'STEM & Technology': 'STEM & Coding',
}

function saveRecord(fields) {
  return fetch(API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.AIRTABLE_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ records: [{ fields }] }),
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { name, url, category, city, description, priceRange, hours, email, notes } = req.body

  if (!name || !category || !city || !email) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  const fields = {
    'Camp Name': name,
    'Description': description || undefined,
    'Price Range': priceRange || undefined,
    'Hours': hours || undefined,
  }

  // Anything that doesn't match an Airtable option goes in the notes instead,
  // so the submission is still saved.
  const reviewNotes = [`Submitted by: ${email}`]
  const knownCategory = OLD_CATEGORY_NAMES[category] || category
  if (SUBMIT_CATEGORIES.includes(knownCategory)) {
    fields['Primary Category'] = knownCategory
  } else {
    reviewNotes.push(`Category entered: ${category}`)
  }

  // Only include City if it's one of the confirmed valid values
  const validCities = SITE.submitCities
  if (validCities.includes(city)) {
    fields['City'] = city
  } else {
    reviewNotes.push(`City entered: ${city}`)
  }
  if (notes) reviewNotes.push(notes)
  fields['Special Features'] = reviewNotes.join('\n\n')

  // Tag non-Austin submissions with their metro. (Austin camps leave it blank,
  // so this needs no Metro field in Airtable until a second site launches.)
  if (SITE.metro !== 'Austin') {
    fields['Metro'] = [SITE.metro]
  }

  if (url) fields['URL'] = url
  fields['Status'] = 'Pending'

  // Remove undefined values
  Object.keys(fields).forEach((key) => {
    if (fields[key] === undefined) delete fields[key]
  })

  try {
    let airtableRes = await saveRecord(fields)

    // If an option was renamed or removed in Airtable, save without the
    // dropdown fields and keep what the camp picked in the notes.
    if (airtableRes.status === 422) {
      console.error('Airtable refused a submission, retrying without dropdowns:', await airtableRes.text())
      const { 'Primary Category': _category, City: _city, ...rest } = fields
      rest['Special Features'] = `${fields['Special Features']}\n\nCategory picked: ${category}\nCity picked: ${city}`
      airtableRes = await saveRecord(rest)
    }

    if (!airtableRes.ok) {
      const errData = await airtableRes.json()
      console.error('Airtable error:', errData)
      return res.status(500).json({ error: 'Failed to save submission' })
    }

    return res.status(200).json({ success: true })
  } catch (err) {
    console.error('Submit camp error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
