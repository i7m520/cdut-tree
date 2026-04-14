import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

export function fetchTree(year) {
  return api.get('/tree', { params: { year } }).then(r => r.data)
}

export function fetchYears() {
  return api.get('/years').then(r => r.data)
}

export function fetchDetail(name, year, type) {
  return api.get('/detail', { params: { name, year, type } }).then(r => r.data)
}

export function fetchSchools() {
  return api.get('/schools').then(r => r.data)
}

export function fetchColleges() {
  return api.get('/colleges').then(r => r.data)
}

export function fetchMajors() {
  return api.get('/majors').then(r => r.data)
}

export function searchKeyword(keyword) {
  return api.get('/search', { params: { keyword } }).then(r => r.data)
}

export function searchCollege(keyword) {
  return api.get('/search/college', { params: { keyword } }).then(r => r.data)
}

export function searchMajor(keyword) {
  return api.get('/search/major', { params: { keyword } }).then(r => r.data)
}
