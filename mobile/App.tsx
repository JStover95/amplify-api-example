import React, { useEffect, useState } from "react";
import { Button, View, StyleSheet, Text } from "react-native";

import { Amplify } from "aws-amplify";
import { Authenticator, useAuthenticator } from "@aws-amplify/ui-react-native";

import outputs from "./amplify_outputs.json";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { SignatureV4 } from "@smithy/signature-v4";
import { fetchAuthSession } from "aws-amplify/auth";
import { Sha256 } from "@aws-crypto/sha256-js";
import { HttpRequest } from "@smithy/protocol-http";

Amplify.configure(outputs);

const API_URL = "https://ugs1n7jhvi.execute-api.us-east-1.amazonaws.com";
const API_STAGE = "prod";

const makeRequest = async (path: string) => {
  const session = await fetchAuthSession();
  const url = new URL(API_URL);
  url.pathname = `${API_STAGE}/${path}`;

  if (!session.credentials) {
    throw new Error("No credentials found");
  }

  const signer = new SignatureV4({
    region: "us-east-1",
    service: "execute-api",
    credentials: {
      accessKeyId: session.credentials.accessKeyId,
      secretAccessKey: session.credentials.secretAccessKey,
      sessionToken: session.credentials.sessionToken,
    },
    sha256: Sha256,
  });

  const request = new HttpRequest({
    method: "GET",
    hostname: url.hostname,
    path: url.pathname,
    headers: {
      "Content-Type": "application/json",
      host: url.hostname,
    },
  });

  const signedRequest = await signer.sign(request);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: signedRequest.headers,
  }).then((response) => response.text());

  return response;
};

const FetchExampleComponent = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await makeRequest("hello");
        setData(data);
      } catch (error) {
        console.log("GET call failed: ", error);
      }
    };
    fetchData();
  }, []);

  return (
    <View>
      <Text>{data}</Text>
    </View>
  );
};

const SignOutButton = () => {
  const { signOut } = useAuthenticator();

  return (
    <View style={styles.signOutButton}>
      <Button title="Sign Out" onPress={signOut} />
    </View>
  );
};

const App = () => {
  return (
    <SafeAreaProvider style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <Authenticator.Provider>
          <Authenticator>
            <SignOutButton />
            <FetchExampleComponent />
          </Authenticator>
        </Authenticator.Provider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  signOutButton: {
    alignSelf: "flex-end",
  },
});

export default App;
