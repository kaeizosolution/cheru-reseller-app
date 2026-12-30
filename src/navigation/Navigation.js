import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer } from '@react-navigation/native'
import Splash from '../screens/Splash/Splash'
import Login from '../screens/Auth/Login'
import Register from '../screens/Auth/Register'
import Forgotpassword from '../screens/Auth/Forgotpassword'
import Dashboard from '../screens/Dashboard/Dashboard'
import My from '../screens/My/My'
import Account from '../screens/My/Account'
import Returns from '../screens/My/Returns'
import ChangePassword from '../screens/My/ChangePassword'
import Reviews from '../screens/My/Reviews'
import Earning from '../screens/Earning/Earning'
import Product from '../screens/Product/Product'
import Simpleproduct from '../screens/Product/Simpleproduct'
import Variableproduct from '../screens/Product/Variableproduct'
import Order from '../screens/Order/Order'
import Chat from '../screens/Chat/Chat'

const Navigation = () => {

  const stack = createNativeStackNavigator()

  return (
    <NavigationContainer>
      <stack.Navigator screenOptions={{headerShown: false}}>
        <stack.Screen name="Splash" component={Splash} />
        <stack.Screen name="Login" component={Login} />
        <stack.Screen name="Register" component={Register} />
        <stack.Screen name="Forgotpassword" component={Forgotpassword} />
        

        <stack.Screen name="Dashboard" component={Dashboard} />
        <stack.Screen name="Earning" component={Earning} />
        <stack.Screen name="Product" component={Product} />
        <stack.Screen name="Simpleproduct" component={Simpleproduct} />
        <stack.Screen name="Variableproduct" component={Variableproduct} />
        <stack.Screen name="Order" component={Order} />

        <stack.Screen name="My" component={My} />
        <stack.Screen name="Account" component={Account} />
        <stack.Screen name="ChangePassword" component={ChangePassword} />
        <stack.Screen name="Reviews" component={Reviews} />
        <stack.Screen name="Returns" component={Returns} />
        <stack.Screen name="Chat" component={Chat} />

      </stack.Navigator>
    </NavigationContainer>
  )
}

export default Navigation

const styles = StyleSheet.create({})