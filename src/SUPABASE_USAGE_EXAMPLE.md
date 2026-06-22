// Example: How to use Supabase in your components

import { useSupabase } from '../hooks/useSupabase'

// In your component:
const MyComponent = () => {
  const { supabase, session, loading } = useSupabase()

  const fetchData = async () => {
    try {
      const { data, error } = await supabase
        .from('your_table_name')
        .select('*')

      if (error) throw error
      console.log('Data:', data)
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const insertData = async () => {
    try {
      const { data, error } = await supabase
        .from('your_table_name')
        .insert([{ column1: 'value1', column2: 'value2' }])

      if (error) throw error
      console.log('Inserted:', data)
    } catch (error) {
      console.error('Error:', error)
    }
  }

  return (
    <div>
      {loading ? <p>Loading...</p> : <p>Session: {session ? 'Active' : 'Inactive'}</p>}
      <button onClick={fetchData}>Fetch Data</button>
      <button onClick={insertData}>Insert Data</button>
    </div>
  )
}

export default MyComponent
