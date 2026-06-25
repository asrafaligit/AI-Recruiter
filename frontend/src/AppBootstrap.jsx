import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { api } from "./api/client.js";
import { fetchMe } from "./store/slices/authSlice.js";

export default function AppBootstrap({ children }) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (api.accessToken) {
      dispatch(fetchMe());
    }
  }, [dispatch]);

  return children;
}
