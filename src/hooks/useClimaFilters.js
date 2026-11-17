import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GLOSSARIO, normalizeMass } from '../constants/glossario'
import { getAuditBucket } from '../constants/climaStatus'

const parseCsvParam = (val) => (val ? val.split(',').map((s) => s.trim()).filter(Boolean) : [])

export function useClimaFilters(allData = []) {
  const [searchParams, setSearchParams] = useSearchParams()

  const selectedYears = useMemo(
    () => parseCsvParam(searchParams.get('anos')).map(Number).filter((n) => !Number.isNaN(n)),
    [searchParams]
  )
  const selectedRegions = useMemo(() => parseCsvParam(searchParams.get('regioes')), [searchParams])
  const selectedSeasons = useMemo(() => parseCsvParam(searchParams.get('estacoes')), [searchParams])
  const selectedMasses = useMemo(() => parseCsvParam(searchParams.get('massas')), [searchParams])
  const selectedAuditStatuses = useMemo(() => parseCsvParam(searchParams.get('status')), [searchParams])
  const onlyDivergent = searchParams.get('divergiu') === '1'
  const textSearch = searchParams.get('q') || ''
  const startDate = searchParams.get('inicio') || ''
  const endDate = searchParams.get('fim') || ''

  const updateParams = useCallback((mutator) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      mutator(next)
      return next
    }, { replace: true })
  }, [setSearchParams])

  const setListParam = useCallback((key, list) => {
    updateParams((next) => {
      if (list && list.length > 0) next.set(key, list.join(','))
      else next.delete(key)
    })
  }, [updateParams])

  const setSelectedYears = useCallback((years) => {
    updateParams((next) => {
      if (years && years.length > 0) {
        next.set('anos', years.join(','))
        // Conflict prevention: choosing specific years clears custom date range
        next.delete('inicio')
        next.delete('fim')
      } else {
        next.delete('anos')
      }
    })
  }, [updateParams])

  const setSelectedRegions = useCallback((v) => setListParam('regioes', v), [setListParam])
  const setSelectedSeasons = useCallback((v) => setListParam('estacoes', v), [setListParam])
  const setSelectedMasses = useCallback((v) => setListParam('massas', v), [setListParam])
  const setSelectedAuditStatuses = useCallback((v) => setListParam('status', v), [setListParam])

  const setOnlyDivergent = useCallback((flag) => {
    updateParams((next) => {
      if (flag) next.set('divergiu', '1')
      else next.delete('divergiu')
    })
  }, [updateParams])

  const setTextSearch = useCallback((q) => {
    updateParams((next) => {
      if (q) next.set('q', q)
      else next.delete('q')
    })
  }, [updateParams])

  const setStartDate = useCallback((val) => {
    updateParams((next) => {
      if (val) {
        next.set('inicio', val)
        next.delete('anos')
      } else {
        next.delete('inicio')
      }
    })
  }, [updateParams])

  const setEndDate = useCallback((val) => {
    updateParams((next) => {
      if (val) {
        next.set('fim', val)
        next.delete('anos')
      } else {
        next.delete('fim')
      }
    })
  }, [updateParams])

  const filterOptions = useMemo(() => {
    const years = new Set()
    const regions = new Set()
    const seasons = new Set()
    const masses = new Set()

    allData.forEach((item) => {
      if (item.data_exibicao) {
        const y = new Date(item.data_exibicao).getUTCFullYear()
        if (y && !Number.isNaN(y)) years.add(y)
      }
      if (item.regiao) regions.add(item.regiao)
      if (item.estacao) seasons.add(item.estacao)
      masses.add(normalizeMass(item.massa_de_ar_final))
    })

    const orderedMasses = Object.keys(GLOSSARIO).filter((m) => masses.has(m))

    return {
      years: [...years].sort((a, b) => b - a),
      regions: [...regions].sort(),
      seasons: [...seasons].sort(),
      masses: orderedMasses
    }
  }, [allData])

  const dateRangeInvalid = Boolean(startDate && endDate && startDate > endDate)

  const filteredData = useMemo(() => {
    if (dateRangeInvalid) return []
    const q = textSearch.trim().toLowerCase()

    return allData.filter((item) => {
      if (startDate && item.data_exibicao < startDate) return false
      if (endDate && item.data_exibicao > endDate) return false

      if (selectedYears.length > 0) {
        const itemYear = new Date(item.data_exibicao).getUTCFullYear()
        if (!selectedYears.includes(itemYear)) return false
      }

      if (selectedRegions.length > 0 && !selectedRegions.includes(item.regiao)) return false
      if (selectedSeasons.length > 0 && !selectedSeasons.includes(item.estacao)) return false

      const normFinal = normalizeMass(item.massa_de_ar_final)
      if (selectedMasses.length > 0 && !selectedMasses.includes(normFinal)) return false

      if (selectedAuditStatuses.length > 0) {
        const bucket = getAuditBucket(item.status_informacao)
        if (!selectedAuditStatuses.includes(bucket)) return false
      }

      if (onlyDivergent) {
        const normIa = normalizeMass(item.massa_de_ar_ia)
        if (normIa === normFinal) return false
      }

      if (q) {
        const hay = `${item.descricao || ''} ${item.regiao || ''} ${normFinal} ${item.data_exibicao || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }

      return true
    })
  }, [
    allData,
    startDate,
    endDate,
    dateRangeInvalid,
    selectedYears,
    selectedRegions,
    selectedSeasons,
    selectedMasses,
    selectedAuditStatuses,
    onlyDivergent,
    textSearch
  ])

  const handleToggleFilter = useCallback((item, selectedList, setter) => {
    if (selectedList.includes(item)) {
      setter(selectedList.filter((x) => x !== item))
    } else {
      setter([...selectedList, item])
    }
  }, [])

  const handleResetFilters = useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true })
  }, [setSearchParams])

  const handleLoadAnalysis = useCallback((filters) => {
    if (!filters) return
    updateParams((next) => {
      ['anos', 'inicio', 'fim', 'regioes', 'estacoes', 'massas', 'status', 'divergiu', 'q'].forEach((k) => next.delete(k))
      if (filters.years?.length) next.set('anos', filters.years.join(','))
      else {
        if (filters.startDate) next.set('inicio', filters.startDate)
        if (filters.endDate) next.set('fim', filters.endDate)
      }
      if (filters.regions?.length) next.set('regioes', filters.regions.join(','))
      if (filters.seasons?.length) next.set('estacoes', filters.seasons.join(','))
      if (filters.masses?.length) next.set('massas', filters.masses.join(','))
      if (filters.auditStatuses?.length) next.set('status', filters.auditStatuses.join(','))
      if (filters.onlyDivergent) next.set('divergiu', '1')
      if (filters.textSearch) next.set('q', filters.textSearch)
    })
  }, [updateParams])

  const periodSummary = useMemo(() => {
    if (!filteredData.length) return 'sem registros'
    const dates = filteredData.map((d) => d.data_exibicao).filter(Boolean).sort()
    if (!dates.length) return 'sem datas'
    return `${dates[0]} a ${dates[dates.length - 1]}`
  }, [filteredData])

  return {
    selectedYears, setSelectedYears,
    selectedRegions, setSelectedRegions,
    selectedSeasons, setSelectedSeasons,
    selectedMasses, setSelectedMasses,
    selectedAuditStatuses, setSelectedAuditStatuses,
    onlyDivergent, setOnlyDivergent,
    textSearch, setTextSearch,
    startDate, setStartDate,
    endDate, setEndDate,
    dateRangeInvalid,
    filterOptions,
    filteredData,
    periodSummary,
    handleToggleFilter,
    handleResetFilters,
    handleLoadAnalysis
  }
}
