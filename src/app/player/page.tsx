import PlayerClient from './PlayerClient'

export default function PlayerPage({ searchParams }: { searchParams: { token?: string } }) {
  return <PlayerClient token={searchParams.token ?? ''} />
}
