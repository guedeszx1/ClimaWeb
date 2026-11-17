import { useContext } from 'react'
import { ExportMetadataContext } from './exportMetadataCtx'

export function useExportMetadata() {
  return useContext(ExportMetadataContext)
}
