import { ExportMetadataContext } from './exportMetadataCtx'

export function ExportMetadataProvider({ value, children }) {
  return (
    <ExportMetadataContext.Provider value={value}>
      {children}
    </ExportMetadataContext.Provider>
  )
}
