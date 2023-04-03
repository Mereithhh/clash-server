import './App.css'
import Home from './page/home'
import Login from './page/login/login'
import { checkToken } from './utils/token'

function App() {
  if (checkToken()) {
    return <Home />
  } else {
    return <Login />
  }


}

export default App
